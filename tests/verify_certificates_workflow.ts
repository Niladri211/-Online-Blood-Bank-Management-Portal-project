/**
 * End-to-End Verification Test for LifeFlow Certificates Module
 * Verifies all 14 requirements across both:
 * 1. Spring Boot 3.2 + PostgreSQL 15 (Integrated Mode, port 8080)
 * 2. Express Demo API (Port 3000)
 */

interface LoginResponse {
  token: string;
  id: number;
  email: string;
  fullName: string;
  role: string;
}

interface CertificateResponse {
  id: number;
  certificateNumber: string;
  donationId: number;
  donorId: number;
  donorName: string;
  donorBloodGroup: string;
  bloodBankId: number;
  bloodBankName: string;
  bloodBankCity: string;
  donationDate: string;
  issueDate: string;
  verificationCode: string;
  verifiedByStaffName: string;
  notes: string;
  unitsDonated: number;
  hemoglobinLevel?: any;
  bloodPressure?: any;
}

async function runTestSuite(baseUrl: string, label: string) {
  console.log(`\n======================================================================`);
  console.log(`[TEST SUITE] Running against ${label} (${baseUrl})`);
  console.log(`======================================================================`);

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName} - ${detail || ''}`);
      failed++;
    }
  }

  // Helper fetch with auth
  async function request(path: string, options: RequestInit = {}, token?: string) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      // Not JSON
    }
    return { status: res.status, ok: res.ok, data };
  }

  // 1. Login as existing donor (Alexander Chen)
  console.log('\n--- Test 1: Historical Donor Certificate Retrieval ---');
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  assert(loginRes.status === 200, 'Alex Chen logs into backend successfully');
  const alexToken = loginRes.data.token;

  const alexCerts = await request('/api/certificates/my', { method: 'GET' }, alexToken);
  assert(alexCerts.status === 200, 'Alex Chen retrieves certificates list');
  assert(Array.isArray(alexCerts.data) && alexCerts.data.length >= 1, 'Alex Chen has at least 1 verified certificate on record');

  const cert1: CertificateResponse = alexCerts.data[0];
  assert(cert1.certificateNumber.startsWith('CERT-'), `Certificate has valid format: ${cert1.certificateNumber}`);
  assert(!!cert1.verificationCode, `Certificate contains verification code: ${cert1.verificationCode}`);
  assert(cert1.donorBloodGroup === 'O-', `Certificate contains donor blood group: ${cert1.donorBloodGroup}`);
  assert(cert1.hemoglobinLevel === undefined, 'Certificate strictly omits sensitive medical hemoglobin data (Req 9)');
  assert(cert1.bloodPressure === undefined, 'Certificate strictly omits sensitive medical blood pressure data (Req 9)');

  // 2. New Donor: Empty State Verification (Req 3 & 4)
  console.log('\n--- Test 2: New Donor Zero-Donation Empty State & Scheduled Appt Isolation ---');
  const uniqueEmail = `donor.zero.${Date.now()}@example.org`;

  const regRes = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'New Voluntary Donor',
      email: uniqueEmail,
      password: 'Password@123',
      phoneNumber: '+1-555-099-0011',
      role: 'DONOR',
      bloodGroup: 'B+',
      dateOfBirth: '1998-05-15',
      gender: 'MALE',
      address: '100 Health Way',
      city: 'Metro City',
      state: 'CA',
      pincode: '94103',
    }),
  });
  assert(regRes.status === 200 || regRes.status === 201, 'New donor registered successfully');
  const newDonorToken = regRes.data.token;

  // Check certificates: must be 0 (Empty)
  const emptyCerts = await request('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(emptyCerts.status === 200, 'New donor queries certificates endpoint');
  assert(Array.isArray(emptyCerts.data) && emptyCerts.data.length === 0, 'New donor with 0 completed donations receives empty certificate list (Req 3)');

  // Book a SCHEDULED appointment
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const bookRes = await request(
    '/api/donations',
    {
      method: 'POST',
      body: JSON.stringify({
        bloodBankId: 1,
        appointmentDate: tomorrowStr,
        appointmentTime: '09:00 AM – 10:00 AM',
        medicalDeclaration: 'Healthy voluntary donor',
      }),
    },
    newDonorToken
  );
  assert(bookRes.status === 200 || bookRes.status === 201, 'New donor successfully schedules an appointment');
  const apptId = bookRes.data.id;

  // Verify scheduled appointment did NOT generate a certificate (Req 4)
  const afterScheduleCerts = await request('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(
    Array.isArray(afterScheduleCerts.data) && afterScheduleCerts.data.length === 0,
    'SCHEDULED appointment does NOT generate a certificate (Req 4)'
  );

  // 3. Security: Donor cannot self-verify donation
  console.log('\n--- Test 3: Self-Verification Rejection & Staff Verification Workflow ---');
  const selfVerify = await request(`/api/donations/${apptId}/verify-completion`, { method: 'POST' }, newDonorToken);
  assert(selfVerify.status === 403, 'Donor cannot self-verify donation (403 Forbidden returned)');

  // Staff login
  const staffLogin = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff.redcross@lifeflow.org', password: 'Password@123' }),
  });
  assert(staffLogin.status === 200, 'Blood bank staff logs in successfully');
  const staffToken = staffLogin.data.token;

  // Staff verifies completed donation and issues certificate (Req 5 & 6)
  const verifyRes = await request(
    `/api/donations/${apptId}/verify-completion`,
    {
      method: 'POST',
      body: JSON.stringify({ unitsDonated: 1, notes: 'Whole blood donation collection verified by clinical staff' }),
    },
    staffToken
  );
  assert(verifyRes.status === 200 || verifyRes.status === 201, 'Authorized staff verifies donation and issues certificate');
  assert(verifyRes.data.certificateNumber && verifyRes.data.certificateNumber.startsWith('CERT-'), 'Generated certificate has unique certificate number');
  assert(verifyRes.data.verificationCode && verifyRes.data.verificationCode.startsWith('VRF-'), 'Generated certificate has verification code');
  const newCertId = verifyRes.data.id;

  // 4. Duplicate Issuance Prevention (Req 10)
  console.log('\n--- Test 4: Duplicate Certificate Prevention ---');
  const dupRes = await request(
    `/api/donations/${apptId}/verify-completion`,
    {
      method: 'POST',
      body: JSON.stringify({ unitsDonated: 1 }),
    },
    staffToken
  );
  assert(dupRes.status === 400, 'Duplicate certificate issuance for the same donation is rejected (400 Bad Request) (Req 10)');

  // 5. Donor verifies issued certificate in /api/certificates/my
  console.log('\n--- Test 5: Donor Access to Issued Certificate ---');
  const donorCertsAfter = await request('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(donorCertsAfter.status === 200, 'Donor queries certificates after staff verification');
  assert(
    Array.isArray(donorCertsAfter.data) && donorCertsAfter.data.length === 1,
    'Donor now has exactly 1 verified certificate available'
  );
  assert(donorCertsAfter.data[0].id === newCertId, 'Certificate matches newly issued record');

  // 6. Cross-Donor Security Validation: Unauthorized Donor B cannot view Donor A's Certificate (Req 10)
  console.log('\n--- Test 6: Cross-Donor Unauthorized Access (403 Forbidden) ---');
  // Alex tries to access new donor's certificate ID:
  const crossAccess = await request(`/api/certificates/${newCertId}`, { method: 'GET' }, alexToken);
  assert(
    crossAccess.status === 403,
    `Cross-donor access to certificate #${newCertId} is blocked with 403 Forbidden (Req 10)`
  );

  // But the certificate owner CAN access it:
  const ownerAccess = await request(`/api/certificates/${newCertId}`, { method: 'GET' }, newDonorToken);
  assert(ownerAccess.status === 200, 'Certificate owner can access their certificate by ID');

  // And staff CAN access it:
  const staffAccess = await request(`/api/certificates/${newCertId}`, { method: 'GET' }, staffToken);
  assert(staffAccess.status === 200, 'Authorized blood bank staff can access the certificate by ID');

  console.log(`\nResults for ${label}: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    throw new Error(`Test suite failed with ${failed} failures on ${label}`);
  }
}

async function main() {
  console.log('Starting LifeFlow Certificates Module Comprehensive Verification...\n');

  // Test Spring Boot + PostgreSQL 15 on port 8080
  await runTestSuite('http://localhost:8080', 'Spring Boot 3.2 + PostgreSQL 15 (Integrated)');

  // Test Express Demo Server on port 3000
  await runTestSuite('http://localhost:3000', 'Express Dev Server (Demo Mode)');

  console.log('\n======================================================================');
  console.log('ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY ACROSS BOTH MODES!');
  console.log('======================================================================\n');
}

main().catch((err) => {
  console.error('\nVerification run failed:', err);
  process.exit(1);
});
