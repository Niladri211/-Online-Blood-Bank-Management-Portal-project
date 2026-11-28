/**
 * Comprehensive End-to-End Test Suite for Staff Phlebotomy & Screening Workflow
 * Tests across:
 * 1. Spring Boot 3.2 + PostgreSQL 15 (Port 8080)
 * 2. Express Server (Port 3000)
 */

interface AuthTokens {
  donorToken: string;
  donorId: number;
  donorEmail: string;
  staffToken: string;
  staffId: number;
  staffEmail: string;
}

async function runStaffWorkflowSuite(baseUrl: string, label: string) {
  console.log(`\n======================================================================`);
  console.log(`[TEST SUITE] Blood Bank Staff Phlebotomy & Screening Workflow: ${label}`);
  console.log(`Target Base URL: ${baseUrl}`);
  console.log(`======================================================================\n`);

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}${detail ? ' - ' + detail : ''}`);
      failed++;
    }
  }

  async function req(path: string, options: RequestInit = {}, token?: string) {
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
      // not JSON
    }
    return { status: res.status, ok: res.ok, data };
  }

  // Step 1: Role-Based Authorization Tests
  console.log('--- Step 1: Role-Based Security & Permissions ---');

  // 1.1 Unauthenticated access to facility donations
  const unauthGet = await req('/api/donations');
  assert(unauthGet.status === 401 || unauthGet.status === 403, 'Unauthenticated GET /api/donations is rejected with 401/403');

  // 1.2 Unauthenticated access to screen-and-collect
  const unauthPost = await req('/api/donations/1/screen-and-collect', {
    method: 'POST',
    body: JSON.stringify({ hemoglobinLevel: 13.5, bloodPressure: '120/80', screeningOutcome: 'PASSED' }),
  });
  assert(unauthPost.status === 401 || unauthPost.status === 403, 'Unauthenticated POST /api/donations/1/screen-and-collect is rejected with 401/403');

  // 1.3 Login as DONOR (Alex Chen)
  const donorLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  assert(donorLogin.status === 200 && !!donorLogin.data?.token, 'Donor login succeeds');
  const donorToken = donorLogin.data?.token;

  // 1.4 DONOR role forbidden from accessing facility appointments
  const donorGetFacility = await req('/api/donations', { method: 'GET' }, donorToken);
  assert(donorGetFacility.status === 403, 'DONOR role is forbidden (403) from accessing staff facility appointments');

  // 1.5 DONOR role forbidden from recording clinical screening
  const donorScreenCollect = await req('/api/donations/1/screen-and-collect', {
    method: 'POST',
    body: JSON.stringify({ hemoglobinLevel: 13.5, bloodPressure: '120/80', screeningOutcome: 'PASSED' }),
  }, donorToken);
  assert(donorScreenCollect.status === 403, 'DONOR role is forbidden (403) from recording screening and collection');

  // 1.6 Login as Staff (Elena Rostova - Lab Technologist)
  const staffLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff.redcross@lifeflow.org', password: 'Password@123' }),
  });
  assert(staffLogin.status === 200 && !!staffLogin.data?.token, 'Staff login succeeds');
  const staffToken = staffLogin.data?.token;

  // 1.7 Staff can retrieve facility appointments
  const staffGetDonations = await req('/api/donations', { method: 'GET' }, staffToken);
  assert(staffGetDonations.status === 200 && Array.isArray(staffGetDonations.data), 'Authorized staff retrieves facility appointments');
  assert(staffGetDonations.data.length > 0, `Facility appointments list contains records (found: ${staffGetDonations.data.length})`);

  // Step 2: Register a New Donor for Clean End-to-End Isolation
  console.log('\n--- Step 2: Register New Donor & Schedule Appointment ---');
  const timestamp = Date.now();
  const newDonorEmail = `phlebotomy.donor.${timestamp}@example.org`;
  const registerRes = await req('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: newDonorEmail,
      password: 'Password@123',
      fullName: `Screening Test Donor ${timestamp}`,
      phoneNumber: '+1-555-900-' + String(timestamp).slice(-4),
      role: 'DONOR',
      bloodGroup: 'B+',
      dateOfBirth: '1998-06-15',
      gender: 'MALE',
      address: '77 Medical Center Blvd',
      city: 'Metro City',
      state: 'CA',
      pincode: '94103',
    }),
  });
  assert(registerRes.status === 200 || registerRes.status === 201, `New test donor registered (${newDonorEmail})`);
  const newDonorToken = registerRes.data?.token;

  // Verify new donor starts with 0 completed donations and 0 certificates
  const initialHistory = await req('/api/donations/history', { method: 'GET' }, newDonorToken);
  assert(initialHistory.status === 200 && initialHistory.data.length === 0, 'New donor starts with 0 completed donations in history');

  const initialCerts = await req('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(initialCerts.status === 200 && initialCerts.data.length === 0, 'New donor starts with 0 issued certificates');

  // Donor schedules an appointment
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const apptDateStr = tomorrow.toISOString().split('T')[0];

  const bookRes = await req('/api/donations', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: apptDateStr,
      appointmentTime: '09:00 AM – 10:00 AM',
    }),
  }, newDonorToken);
  assert(bookRes.status === 200 || bookRes.status === 201, 'Donor successfully schedules blood donation appointment');
  const appt1Id = bookRes.data?.id;
  assert(bookRes.data?.status === 'SCHEDULED', `Appointment created with status SCHEDULED (id: ${appt1Id})`);
  assert(bookRes.data?.unitsDonated === 0, 'SCHEDULED appointment has unitsDonated = 0');

  // Verify donor still has 0 completed donations and 0 certificates (Rule: Never issue cert for scheduled appointment)
  const historyAfterBook = await req('/api/donations/history', { method: 'GET' }, newDonorToken);
  assert(historyAfterBook.data.length === 0, 'SCHEDULED appointment does NOT appear in completed Donation History');

  const certsAfterBook = await req('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(certsAfterBook.data.length === 0, 'Zero certificates exist after merely scheduling an appointment');

  // Step 3: Clinical Safety & Deferral Validation
  console.log('\n--- Step 3: Regulatory Clinical Screening & Deferral Validation ---');

  // 3.1 Reject missing hemoglobin level
  const noHbRes = await req(`/api/donations/${appt1Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      bloodPressure: '120/80',
    }),
  }, staffToken);
  assert(noHbRes.status === 400, 'Rejects screening with missing hemoglobin level (HTTP 400)');

  // 3.2 Reject missing blood pressure reading
  const noBpRes = await req(`/api/donations/${appt1Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      hemoglobinLevel: 13.5,
    }),
  }, staffToken);
  assert(noBpRes.status === 400, 'Rejects screening with missing blood pressure (HTTP 400)');

  // 3.3 Regulatory threshold: PASSED outcome with Hb < 12.5 g/dL must be rejected
  const lowHbPassedRes = await req(`/api/donations/${appt1Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      hemoglobinLevel: 11.2,
      bloodPressure: '115/75',
      screeningNotes: 'Attempting to pass donor with low Hb',
    }),
  }, staffToken);
  assert(lowHbPassedRes.status === 400, 'Rejects PASSED screening when Hemoglobin < 12.5 g/dL (Regulatory Safety Standard)');

  // Step 4: Clinical Deferral Workflow
  console.log('\n--- Step 4: Record Clinical Deferral Workflow ---');
  const deferRes = await req(`/api/donations/${appt1Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'DEFERRED',
      hemoglobinLevel: 11.2,
      bloodPressure: '115/75',
      screeningNotes: 'Hemoglobin below regulatory minimum 12.5 g/dL. Advised dietary iron supplementation.',
    }),
  }, staffToken);
  assert(deferRes.status === 200, 'Staff records DEFERRED screening successfully');
  assert(deferRes.data?.status === 'DEFERRED', `Appointment status updated to DEFERRED (actual: ${deferRes.data?.status})`);
  assert(deferRes.data?.unitsDonated === 0, 'DEFERRED appointment maintains unitsDonated = 0');

  // Verify donor history and certificates still 0
  const historyAfterDefer = await req('/api/donations/history', { method: 'GET' }, newDonorToken);
  assert(historyAfterDefer.data.length === 0, 'DEFERRED appointment does NOT count towards completed donation history');

  const certsAfterDefer = await req('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(certsAfterDefer.data.length === 0, 'Zero certificates issued for clinically DEFERRED appointment');

  // Step 5: Reject Re-Screening of Already Deferred Appointment
  console.log('\n--- Step 5: Prevent Invalid State Transitions on DEFERRED Appointment ---');
  const reScreenDeferred = await req(`/api/donations/${appt1Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      hemoglobinLevel: 14.0,
      bloodPressure: '120/80',
    }),
  }, staffToken);
  assert(reScreenDeferred.status === 400, 'Re-screening an already DEFERRED appointment is rejected (HTTP 400)');

  // Step 6: Full Collection Workflow (PASSED Screening & Blood Unit Inwarding)
  console.log('\n--- Step 6: Verified Screening & Phlebotomy Collection Workflow ---');

  // Donor books another appointment for successful collection
  const apptDate2 = new Date();
  apptDate2.setDate(apptDate2.getDate() + 3);
  const apptDate2Str = apptDate2.toISOString().split('T')[0];

  const book2Res = await req('/api/donations', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: apptDate2Str,
      appointmentTime: '10:30 AM - 11:30 AM',
    }),
  }, newDonorToken);
  assert(book2Res.status === 200 || book2Res.status === 201, 'Donor schedules second appointment');
  const appt2Id = book2Res.data?.id;

  // Count blood units before collection
  const unitsBefore = await req('/api/inventory', { method: 'GET' }, staffToken);
  const initialCount = Array.isArray(unitsBefore.data) ? unitsBefore.data.length : 0;

  // Staff records verified screening (Hb >= 12.5) and collects 1 unit of WHOLE_BLOOD
  const collectRes = await req(`/api/donations/${appt2Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      hemoglobinLevel: 14.5,
      bloodPressure: '120/78',
      unitsDonated: 1,
      componentType: 'WHOLE_BLOOD',
      storageLocation: 'Cold Storage Vault A-07',
      screeningNotes: 'Donor vitals optimal. Phlebotomy completed smoothly.',
      issueCertificate: true,
    }),
  }, staffToken);
  assert(collectRes.status === 200, 'Staff records verified screening and blood collection (HTTP 200)');
  assert(collectRes.data?.status === 'COMPLETED', `Appointment status updated to COMPLETED (actual: ${collectRes.data?.status})`);
  assert(collectRes.data?.unitsDonated === 1, 'Units donated updated to 1');

  // Step 7: Verify Blood Unit Persistence in Inventory
  console.log('\n--- Step 7: Verify Blood Unit Persistence & Inwarding ---');
  const unitsAfter = await req('/api/inventory', { method: 'GET' }, staffToken);
  const finalCount = Array.isArray(unitsAfter.data) ? unitsAfter.data.length : 0;
  assert(finalCount > initialCount, `Inventory count increased (before: ${initialCount}, after: ${finalCount})`);

  // Find the unit created for this donation
  const createdUnit = unitsAfter.data.find((u: any) => Number(u.donationId) === Number(appt2Id));
  assert(!!createdUnit, `Inventory unit found linked to donation ID #${appt2Id}`);
  if (createdUnit) {
    assert(createdUnit.bloodGroup === 'B+', `Unit blood group matches donor blood group: ${createdUnit.bloodGroup}`);
    assert(createdUnit.componentType === 'WHOLE_BLOOD', `Unit component matches: ${createdUnit.componentType}`);
    assert(createdUnit.status === 'AVAILABLE', `Unit status is AVAILABLE`);
    assert(createdUnit.storageLocation === 'Cold Storage Vault A-07', `Storage location recorded correctly`);
  }

  // Step 8: Verify Certificate Issuance Linked to Verified Donation
  console.log('\n--- Step 8: Certificate Issuance & Security Verification ---');
  const donorCerts = await req('/api/certificates/my', { method: 'GET' }, newDonorToken);
  assert(donorCerts.status === 200, 'Donor retrieves certificates list');
  assert(Array.isArray(donorCerts.data) && donorCerts.data.length === 1, `Donor now has exactly 1 verified certificate (found: ${donorCerts.data?.length})`);

  const cert = donorCerts.data[0];
  assert(cert.donationId === appt2Id, `Certificate correctly linked to donation #${appt2Id}`);
  assert(cert.certificateNumber.startsWith('CERT-'), `Certificate has valid number: ${cert.certificateNumber}`);
  assert(!!cert.verificationCode, `Certificate contains verification code: ${cert.verificationCode}`);
  assert(cert.donorBloodGroup === 'B+', `Certificate contains blood group B+`);
  assert(cert.unitsDonated === 1, `Certificate records 1 unit donated`);
  assert(cert.hemoglobinLevel === undefined, 'Certificate strictly omits sensitive clinical vitals (Hb)');
  assert(cert.bloodPressure === undefined, 'Certificate strictly omits sensitive clinical vitals (BP)');

  // Step 9: Verify Donor Donation History & Appointments Separation
  console.log('\n--- Step 9: Donor Overview & Navigation Integrity ---');
  const completedHistory = await req('/api/donations/history', { method: 'GET' }, newDonorToken);
  assert(completedHistory.status === 200, 'Donor retrieves history');
  assert(completedHistory.data.length === 1, `Donor history shows exactly 1 verified completed donation (found: ${completedHistory.data.length})`);
  assert(completedHistory.data[0].id === appt2Id, `History item is donation #${appt2Id}`);

  const allAppointments = await req('/api/donations/appointments', { method: 'GET' }, newDonorToken);
  assert(allAppointments.status === 200, 'Donor retrieves all appointments');
  assert(allAppointments.data.length === 2, `All appointments list shows both records (1 DEFERRED, 1 COMPLETED)`);

  // Step 10: Prevent Duplicate Collection & Invalid Modifications
  console.log('\n--- Step 10: Idempotency & Conflict Rejection ---');
  const duplicateCollect = await req(`/api/donations/${appt2Id}/screen-and-collect`, {
    method: 'POST',
    body: JSON.stringify({
      screeningOutcome: 'PASSED',
      hemoglobinLevel: 14.5,
      bloodPressure: '120/78',
    }),
  }, staffToken);
  assert(duplicateCollect.status === 400, 'Duplicate collection attempt on already COMPLETED donation is rejected (HTTP 400)');

  // Donor cannot cancel completed appointment
  const cancelCompleted = await req(`/api/donations/${appt2Id}/cancel`, { method: 'PATCH' }, newDonorToken);
  assert(cancelCompleted.status === 400 || cancelCompleted.status === 409 || !cancelCompleted.ok, 'Donor cannot cancel an already COMPLETED donation');

  // Summary
  console.log(`\n----------------------------------------------------------------------`);
  console.log(`[RESULTS] ${label}: ${passed} passed, ${failed} failed`);
  console.log(`----------------------------------------------------------------------\n`);

  if (failed > 0) {
    throw new Error(`Test suite failed for ${label}: ${failed} failures.`);
  }
}

async function main() {
  console.log('LifeFlow Staff Phlebotomy & Screening Workflow Verification');
  console.log('Testing both Spring Boot Backend (Port 8080) and Express Server (Port 3000)...');

  try {
    // 1. Run against Spring Boot 3.2 + PostgreSQL 15
    await runStaffWorkflowSuite('http://localhost:8080', 'Spring Boot 3.2 + PostgreSQL');

    // 2. Run against Express Demo Server
    await runStaffWorkflowSuite('http://localhost:3000', 'Express Demo Server');

    console.log('\n======================================================================');
    console.log('ALL VERIFICATION SUITES COMPLETED SUCCESSFULLY ACROSS BOTH BACKENDS!');
    console.log('======================================================================\n');
    process.exit(0);
  } catch (err: any) {
    console.error('\nVerification failed:', err.message);
    process.exit(1);
  }
}

main();
