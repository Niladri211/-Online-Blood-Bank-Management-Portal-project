/**
 * Comprehensive End-to-End Verification of Integrated Spring Boot + PostgreSQL Appointment Workflow
 * LifeFlow - Online Blood Bank Management Portal
 */
import { execSync } from 'child_process';

const BASE_URL = 'http://localhost:8080';
const PSQL_BIN = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';

function queryPostgres(sql: string): string {
  try {
    const output = execSync(`"${PSQL_BIN}" -U postgres -d bloodbank_db -t -A -c "${sql}"`, {
      env: { ...process.env, PGPASSWORD: 'root' },
      encoding: 'utf-8',
    });
    return output.trim();
  } catch (err: any) {
    throw new Error(`PostgreSQL query error: ${err.message}`);
  }
}

async function runVerification() {
  console.log('\n======================================================================');
  console.log('LIFEFLOW PORTAL - SPRING BOOT + POSTGRESQL INTEGRATION VERIFICATION');
  console.log('======================================================================\n');

  // STEP 1: AUTHENTICATION
  console.log('[STEP 1] Authenticating donor.alex@example.org against Spring Boot...');
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'donor.alex@example.org',
      password: 'Password@123',
    }),
  });
  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }
  const loginData = await loginRes.json();
  const token = loginData.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  console.log(`  -> Login Success! Authenticated User: ${loginData.fullName} (ID: ${loginData.id}, Role: ${loginData.role})`);

  // STEP 2: PROFILE RETRIEVAL AND ACCURATE LOCATION
  console.log('\n[STEP 2] Fetching profile via GET /api/donors/me...');
  const profileRes = await fetch(`${BASE_URL}/api/donors/me`, {
    headers: authHeaders,
  });
  if (!profileRes.ok) {
    throw new Error(`Failed to get profile: ${profileRes.status} ${await profileRes.text()}`);
  }
  const profile = await profileRes.json();
  console.log(`  -> Profile: Name="${profile.fullName}", Blood="${profile.bloodGroup}", City="${profile.city}", State="${profile.state}"`);
  if (!profile.fullName || !profile.bloodGroup) {
    throw new Error('Profile missing required fields');
  }

  // STEP 3: CREATE APPOINTMENT
  console.log('\n[STEP 3] Booking appointment via POST /api/donations with full time slot range...');
  const targetDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const timeSlot = '09:00 AM – 10:00 AM';

  const createRes = await fetch(`${BASE_URL}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: targetDate,
      appointmentTime: timeSlot,
      medicalDeclaration: 'Comprehensive integration test booking for voluntary apheresis.',
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Failed to create appointment: ${createRes.status} ${await createRes.text()}`);
  }
  const createdAppt = await createRes.json();
  const apptId = createdAppt.id;
  console.log(`  -> Appointment Created: ID=${apptId}, Date=${createdAppt.appointmentDate}, Time="${createdAppt.appointmentTime}", Status=${createdAppt.status}`);

  // STEP 4: VERIFY POSTGRESQL DIRECTLY
  console.log('\n[STEP 4] Querying PostgreSQL table donations directly via psql...');
  const psqlRow1 = queryPostgres(`SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = ${apptId};`);
  console.log(`  -> Live PostgreSQL Record: ${psqlRow1}`);
  if (!psqlRow1.includes('SCHEDULED') || !psqlRow1.includes(targetDate)) {
    throw new Error(`PostgreSQL record mismatch: ${psqlRow1}`);
  }

  // STEP 5: RETRIEVE VIA GET /api/donations/my
  console.log('\n[STEP 5] Retrieving appointments via GET /api/donations/my...');
  const myRes = await fetch(`${BASE_URL}/api/donations/my`, {
    headers: authHeaders,
  });
  if (!myRes.ok) {
    throw new Error(`Failed to get my donations: ${myRes.status}`);
  }
  const myDonations: any[] = await myRes.json();
  const found = myDonations.find((d) => d.id === apptId);
  if (!found) {
    throw new Error(`Created appointment ${apptId} not found in /api/donations/my!`);
  }
  console.log(`  -> Retrieved from API: ID=${found.id}, Slot="${found.appointmentTime}", Status=${found.status}`);

  // STEP 6: RESCHEDULE APPOINTMENT
  console.log('\n[STEP 6] Rescheduling appointment via PATCH /api/donations/:id/reschedule...');
  const rescheduleDate = new Date(Date.now() + 18 * 86400000).toISOString().slice(0, 10);
  const rescheduleSlot = '02:00 PM – 03:00 PM';

  const rescheduleRes = await fetch(`${BASE_URL}/api/donations/${apptId}/reschedule`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      appointmentDate: rescheduleDate,
      appointmentTime: rescheduleSlot,
      bloodBankId: 1,
    }),
  });
  if (!rescheduleRes.ok) {
    throw new Error(`Failed to reschedule: ${rescheduleRes.status} ${await rescheduleRes.text()}`);
  }
  const updatedAppt = await rescheduleRes.json();
  console.log(`  -> Rescheduled API Response: ID=${updatedAppt.id}, NewDate=${updatedAppt.appointmentDate}, NewSlot="${updatedAppt.appointmentTime}", Status=${updatedAppt.status}`);

  // STEP 7: VERIFY POSTGRESQL IN-PLACE UPDATE
  console.log('\n[STEP 7] Querying PostgreSQL directly to verify in-place record update...');
  const psqlRow2 = queryPostgres(`SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = ${apptId};`);
  console.log(`  -> Live PostgreSQL Record (Rescheduled): ${psqlRow2}`);
  if (!psqlRow2.includes(rescheduleDate) || !psqlRow2.includes('SCHEDULED')) {
    throw new Error(`PostgreSQL update not reflected: ${psqlRow2}`);
  }

  // STEP 8: CANCEL APPOINTMENT
  console.log('\n[STEP 8] Cancelling appointment via PATCH /api/donations/:id/cancel...');
  const cancelRes = await fetch(`${BASE_URL}/api/donations/${apptId}/cancel`, {
    method: 'PATCH',
    headers: authHeaders,
  });
  if (!cancelRes.ok) {
    throw new Error(`Failed to cancel: ${cancelRes.status} ${await cancelRes.text()}`);
  }
  const cancelledAppt = await cancelRes.json();
  console.log(`  -> Cancel API Response: ID=${cancelledAppt.id}, Status=${cancelledAppt.status}`);

  // STEP 9: VERIFY POSTGRESQL STATUS = CANCELLED (NOT DELETED)
  console.log('\n[STEP 9] Querying PostgreSQL directly to verify record preserved as CANCELLED...');
  const psqlRow3 = queryPostgres(`SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = ${apptId};`);
  console.log(`  -> Live PostgreSQL Record (Cancelled): ${psqlRow3}`);
  if (!psqlRow3.includes('CANCELLED')) {
    throw new Error(`PostgreSQL status not CANCELLED: ${psqlRow3}`);
  }

  // STEP 10: REJECT RE-CANCELLATION OF TERMINAL APPOINTMENT (400)
  console.log('\n[STEP 10] Testing invalid terminal cancellation attempt...');
  const terminalCancelRes = await fetch(`${BASE_URL}/api/donations/${apptId}/cancel`, {
    method: 'PATCH',
    headers: authHeaders,
  });
  const terminalCancelBody = await terminalCancelRes.json();
  console.log(`  -> Response: HTTP ${terminalCancelRes.status} - "${terminalCancelBody.message}"`);
  if (terminalCancelRes.status !== 400 || !terminalCancelBody.message.includes('Only scheduled')) {
    throw new Error(`Expected 400 Bad Request for terminal cancellation, got ${terminalCancelRes.status}`);
  }

  // STEP 11: REJECT UNAUTHORIZED CANCELLATION BY ANOTHER DONOR (403)
  console.log('\n[STEP 11] Testing unauthorized access by another donor account...');
  const donor2LoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'new.donor@example.org', password: 'Password@123' }),
  });
  const donor2Token = (await donor2LoginRes.json()).token;

  const unauthRes = await fetch(`${BASE_URL}/api/donations/${apptId}/cancel`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${donor2Token}`,
    },
  });
  const unauthBody = await unauthRes.json();
  console.log(`  -> Response: HTTP ${unauthRes.status} - "${unauthBody.message}"`);
  if (unauthRes.status !== 403) {
    throw new Error(`Expected 403 Forbidden for unauthorized donor, got ${unauthRes.status}`);
  }

  // STEP 12: REJECT DUPLICATE BOOKING ON SAME DATE (400)
  console.log('\n[STEP 12] Testing duplicate appointment booking on the same date...');
  const activeDate = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);
  const activeRes = await fetch(`${BASE_URL}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: activeDate,
      appointmentTime: '10:00 AM – 11:00 AM',
      medicalDeclaration: 'Valid active appointment',
    }),
  });
  const activeData = await activeRes.json();
  console.log(`  -> Active booking created on ${activeDate} (ID: ${activeData.id})`);

  const dupRes = await fetch(`${BASE_URL}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: activeDate,
      appointmentTime: '03:00 PM – 04:00 PM',
      medicalDeclaration: 'Duplicate booking attempt',
    }),
  });
  const dupBody = await dupRes.json();
  console.log(`  -> Response: HTTP ${dupRes.status} - "${dupBody.message}"`);
  if (dupRes.status !== 400 || !dupBody.message.includes('already have an active appointment')) {
    throw new Error(`Expected 400 Bad Request for duplicate booking, got ${dupRes.status}`);
  }

  // STEP 13: REJECT PAST DATE BOOKING (400)
  console.log('\n[STEP 13] Testing past appointment date validation...');
  const pastRes = await fetch(`${BASE_URL}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: '2023-01-01',
      appointmentTime: '09:00 AM – 10:00 AM',
    }),
  });
  const pastBody = await pastRes.json();
  console.log(`  -> Response: HTTP ${pastRes.status} - "${pastBody.message}"`);
  if (pastRes.status !== 400 || !pastBody.message.includes('past')) {
    throw new Error(`Expected 400 Bad Request for past date, got ${pastRes.status}`);
  }

  // STEP 14: REJECT UNSUPPORTED TIME SLOT (400)
  console.log('\n[STEP 14] Testing unsupported time slot rejection...');
  const badSlotRes = await fetch(`${BASE_URL}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      appointmentTime: '06:00 AM – 07:00 AM',
    }),
  });
  const badSlotBody = await badSlotRes.json();
  console.log(`  -> Response: HTTP ${badSlotRes.status} - "${badSlotBody.message}"`);
  if (badSlotRes.status !== 400 || !badSlotBody.message.includes('Unsupported appointment time slot')) {
    throw new Error(`Expected 400 Bad Request for unsupported time slot, got ${badSlotRes.status}`);
  }

  console.log('\n======================================================================');
  console.log('SUCCESS: ALL 14 SPRING BOOT + POSTGRESQL INTEGRATION CHECKS PASSED!');
  console.log('======================================================================\n');
}

runVerification().catch((err) => {
  console.error('\nVerification FAILED:', err);
  process.exit(1);
});

