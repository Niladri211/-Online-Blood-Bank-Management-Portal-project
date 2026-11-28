/**
 * Verification Test: Donor Appointments & Donation History Separation
 * 
 * Verifies:
 * 1. Dedicated endpoint GET /api/donations/appointments returns all donor appointments
 * 2. Dedicated endpoint GET /api/donations/history returns ONLY verified completed donations (status === 'COMPLETED')
 * 3. Donors with SCHEDULED appointments have 0 completed donations in /api/donations/history
 * 4. Verifies authenticated donor scoping
 * 5. Verifies both Spring Boot (8080) and Express (3000)
 */

interface DonationItem {
  id: number;
  donorId: number;
  bloodBankId: number;
  bloodBankName: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  unitsDonated?: number;
}

async function testBackend(baseUrl: string, serverName: string) {
  console.log(`\n======================================================`);
  console.log(`[TESTING] ${serverName} at ${baseUrl}`);
  console.log(`======================================================`);

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}: ${detail || ''}`);
      failed++;
    }
  }

  // 1. Authenticate seed donor (Alex Chen)
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });

  assert(loginRes.ok, 'Alex Chen donor login succeeds', `Status: ${loginRes.status}`);
  const loginData = await loginRes.json();
  const token = loginData.token;

  // 2. Fetch all appointments
  const apptsRes = await fetch(`${baseUrl}/api/donations/appointments`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(apptsRes.ok, 'GET /api/donations/appointments succeeds', `Status: ${apptsRes.status}`);
  const appts: DonationItem[] = await apptsRes.json();
  assert(Array.isArray(appts), 'Appointments response is an array', `Length: ${appts?.length}`);

  // 3. Fetch donation history
  const historyRes = await fetch(`${baseUrl}/api/donations/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(historyRes.ok, 'GET /api/donations/history succeeds', `Status: ${historyRes.status}`);
  const history: DonationItem[] = await historyRes.json();
  assert(Array.isArray(history), 'History response is an array', `Length: ${history?.length}`);

  // 4. Verify History strictly contains ONLY completed donations
  const hasNonCompleted = history.some((d: DonationItem) => d.status !== 'COMPLETED');
  assert(!hasNonCompleted, 'Donation history contains strictly COMPLETED donations only', `Non-completed: ${hasNonCompleted}`);

  // 5. Verify Scheduled appointments do not appear in history
  const scheduledInHistory = history.filter((d: DonationItem) => d.status === 'SCHEDULED' || d.status === 'RESCHEDULED');
  assert(scheduledInHistory.length === 0, 'SCHEDULED/RESCHEDULED appointments never appear in /api/donations/history', `Count: ${scheduledInHistory.length}`);

  // 6. Register a new test donor and book an appointment
  const uniqueEmail = `navtest_${Date.now()}@lifeflow.org`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: uniqueEmail,
      password: 'Password@123',
      fullName: 'Navigation Test Donor',
      phoneNumber: '9876543210',
      role: 'DONOR',
      bloodGroup: 'B+',
      city: 'Ranaghat',
      state: 'West Bengal',
      pincode: '741201',
      dateOfBirth: '1998-05-15',
      gender: 'MALE',
    }),
  });

  assert(regRes.ok, 'New donor registration succeeds', `Status: ${regRes.status}`);
  const regData = await regRes.json();
  const newDonorToken = regData.token;

  // Book an appointment for this new donor
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 5);
  const dateStr = tomorrow.toISOString().slice(0, 10);

  const bookRes = await fetch(`${baseUrl}/api/donations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${newDonorToken}`,
    },
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: dateStr,
      appointmentTime: '09:00 AM – 10:00 AM',
      medicalDeclaration: 'Healthy test donor booking',
    }),
  });

  assert(bookRes.ok, 'New donor successfully schedules appointment', `Status: ${bookRes.status}`);

  // Verify Appointments endpoint for new donor returns the appointment with SCHEDULED status
  const newApptsRes = await fetch(`${baseUrl}/api/donations/appointments`, {
    headers: { Authorization: `Bearer ${newDonorToken}` },
  });
  const newAppts: DonationItem[] = await newApptsRes.json();
  assert(newAppts.length >= 1, 'Appointments endpoint returns scheduled appointment for new donor', `Count: ${newAppts.length}`);
  assert(newAppts[0].status === 'SCHEDULED', 'New appointment status is SCHEDULED', `Status: ${newAppts[0]?.status}`);
  assert(newAppts[0].appointmentTime.includes('09:00 AM'), 'Complete time slot is preserved in appointment', `Slot: ${newAppts[0]?.appointmentTime}`);

  // Verify History endpoint for new donor returns 0 records
  const newHistoryRes = await fetch(`${baseUrl}/api/donations/history`, {
    headers: { Authorization: `Bearer ${newDonorToken}` },
  });
  const newHistory: DonationItem[] = await newHistoryRes.json();
  assert(newHistory.length === 0, 'Donation history for new donor with scheduled appointment is strictly 0 (EMPTY)', `Count: ${newHistory.length}`);

  console.log(`\nResults for ${serverName}: ${passed} passed, ${failed} failed.`);
  return failed === 0;
}

async function main() {
  console.log('Starting Navigation & Page Separation Verification Tests...');

  let allPassed = true;

  // Test Express Demo Server (Port 3000)
  try {
    const passedExpress = await testBackend('http://localhost:3000', 'Express Demo API');
    if (!passedExpress) allPassed = false;
  } catch (e: any) {
    console.error('Express test failed:', e.message);
    allPassed = false;
  }

  // Test Spring Boot (Port 8080)
  try {
    const passedSpring = await testBackend('http://localhost:8080', 'Spring Boot API');
    if (!passedSpring) allPassed = false;
  } catch (e: any) {
    console.error('Spring Boot test failed:', e.message);
    allPassed = false;
  }

  if (allPassed) {
    console.log('\nALL BACKEND & PAGE SEPARATION TESTS PASSED SUCCESSFULLY! ✓');
  } else {
    console.error('\nSOME TESTS FAILED.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
