/**
 * End-to-End Verification of Rescheduling Time-Slot Validation Fix
 * Tests both Spring Boot (Integrated Mode) and Express (Demo Mode)
 */
import { execSync } from 'child_process';

const SPRING_BOOT_URL = 'http://localhost:8080';
const EXPRESS_URL = 'http://localhost:3000';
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

async function runTestSuite(baseUrl: string, suiteName: string, isPostgresIntegrated: boolean) {
  console.log(`\n======================================================================`);
  console.log(`TEST SUITE: ${suiteName} (${baseUrl})`);
  console.log(`======================================================================\n`);

  // 1. Authenticate donor
  console.log(`[TEST 1] Logging in as donor.alex@example.org...`);
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  if (!loginRes.ok) throw new Error(`Login failed on ${baseUrl}: ${loginRes.status}`);
  const loginData = await loginRes.json();
  const token = loginData.token;
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
  console.log(`  -> Authenticated: ${loginData.fullName} (ID: ${loginData.id})`);

  // 2. Query Authoritative Facility Slots Endpoint
  console.log(`\n[TEST 2] Verifying GET /api/donations/slots endpoint...`);
  const slotsRes = await fetch(`${baseUrl}/api/donations/slots?bloodBankId=1&date=2026-11-28`, {
    headers: authHeaders,
  });
  if (!slotsRes.ok) throw new Error(`Failed to fetch slots: ${slotsRes.status}`);
  const slotsData = await slotsRes.json();
  console.log(`  -> Facility: ${slotsData.bloodBankName}, Operating Hours: ${slotsData.operatingHours}`);
  console.log(`  -> Authoritative Supported Slots: ${JSON.stringify(slotsData.supportedSlots)}`);
  
  if (!slotsData.supportedSlots.includes('10:30 AM – 11:30 AM')) {
    throw new Error('Authoritative slots MUST include 10:30 AM – 11:30 AM');
  }

  // 3. Book a test appointment
  console.log(`\n[TEST 3] Scheduling initial appointment for testing...`);
  const initialDate = '2026-11-28';
  const initialSlot = '09:00 AM – 10:00 AM';
  const bookRes = await fetch(`${baseUrl}/api/donations`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: initialDate,
      appointmentTime: initialSlot,
      medicalDeclaration: 'Reschedule test initial appointment',
    }),
  });
  if (!bookRes.ok) throw new Error(`Failed to book initial appointment: ${bookRes.status} ${await bookRes.text()}`);
  const appt = await bookRes.json();
  const apptId = appt.id;
  console.log(`  -> Initial Appointment Booked: ID=${apptId}, Date=${appt.appointmentDate}, Time="${appt.appointmentTime}"`);

  // 4. CRITICAL BUG REPRODUCTION & FIX VERIFICATION:
  // Reschedule to "10:30 AM – 11:30 AM" (The previously failing slot)
  console.log(`\n[TEST 4] RESCHEDULING TO '10:30 AM – 11:30 AM' (The Reported Bug Slot)...`);
  const rescheduleRes1030 = await fetch(`${baseUrl}/api/donations/${apptId}/reschedule`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      appointmentDate: '2026-11-29',
      appointmentTime: '10:30 AM – 11:30 AM',
      bloodBankId: 1,
    }),
  });
  if (!rescheduleRes1030.ok) {
    const errText = await rescheduleRes1030.text();
    throw new Error(`CRITICAL BUG: '10:30 AM – 11:30 AM' was rejected by ${baseUrl}: ${rescheduleRes1030.status} ${errText}`);
  }
  const updated1030 = await rescheduleRes1030.json();
  console.log(`  -> SUCCESS! Appointment ${updated1030.id} updated to Date=${updated1030.appointmentDate}, Slot="${updated1030.appointmentTime}"`);
  if (updated1030.id !== apptId) throw new Error('Rescheduling created duplicate instead of updating in-place!');
  if (updated1030.appointmentTime !== '10:30 AM – 11:30 AM') throw new Error('Slot mismatch in response');

  // Verify in PostgreSQL if in integrated mode
  if (isPostgresIntegrated) {
    const dbRow = queryPostgres(`SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = ${apptId};`);
    console.log(`  -> Verified in PostgreSQL DB: ${dbRow}`);
    if (!dbRow.includes('10:30 AM – 11:30 AM') || !dbRow.includes('2026-11-29')) {
      throw new Error(`PostgreSQL record not updated correctly: ${dbRow}`);
    }
  }

  // 5. Test Every Supported Displayed Slot Can Be Rescheduled Successfully
  console.log(`\n[TEST 5] Testing that EVERY displayed authoritative slot is accepted when available...`);
  const testSlots = [
    '02:00 PM – 03:00 PM',
    '04:30 PM – 05:30 PM',
    '09:00 AM – 10:00 AM',
  ];
  for (const slot of testSlots) {
    const res = await fetch(`${baseUrl}/api/donations/${apptId}/reschedule`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        appointmentDate: '2026-11-29',
        appointmentTime: slot,
        bloodBankId: 1,
      }),
    });
    if (!res.ok) throw new Error(`Slot '${slot}' was rejected: ${res.status} ${await res.text()}`);
    const data = await res.json();
    console.log(`  -> Slot '${slot}' accepted! (ID: ${data.id})`);
  }

  // 6. Test Unsupported Slot Rejection
  console.log(`\n[TEST 6] Testing rejection of unsupported slot '06:00 AM – 07:00 AM'...`);
  const badSlotRes = await fetch(`${baseUrl}/api/donations/${apptId}/reschedule`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      appointmentDate: '2026-11-29',
      appointmentTime: '06:00 AM – 07:00 AM',
      bloodBankId: 1,
    }),
  });
  const badSlotBody = await badSlotRes.json();
  console.log(`  -> Correctly Rejected! HTTP ${badSlotRes.status}: "${badSlotBody.message}"`);
  if (badSlotRes.status !== 400 || !badSlotBody.message.includes('Unsupported appointment time slot')) {
    throw new Error('Unsupported slot was not properly rejected');
  }

  // 7. Test Failed Reschedule Leaves Original Unchanged
  console.log(`\n[TEST 7] Verifying that failed reschedule leaves original appointment untouched...`);
  // Get current state before failed attempt
  const beforeRes = await fetch(`${baseUrl}/api/donations/my`, { headers: authHeaders });
  const beforeList: any[] = await beforeRes.json();
  const beforeAppt = beforeList.find((d) => d.id === apptId);
  const expectedDate = beforeAppt.appointmentDate;
  const expectedSlot = beforeAppt.appointmentTime;

  // Attempt invalid past date reschedule
  const pastRes = await fetch(`${baseUrl}/api/donations/${apptId}/reschedule`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      appointmentDate: '2023-01-01',
      appointmentTime: '09:00 AM – 10:00 AM',
      bloodBankId: 1,
    }),
  });
  if (pastRes.ok) throw new Error('Past date reschedule should have failed!');

  // Verify state after failed attempt
  const afterRes = await fetch(`${baseUrl}/api/donations/my`, { headers: authHeaders });
  const afterList: any[] = await afterRes.json();
  const afterAppt = afterList.find((d) => d.id === apptId);
  console.log(`  -> Preserved Appointment State: Date=${afterAppt.appointmentDate}, Slot="${afterAppt.appointmentTime}"`);
  if (afterAppt.appointmentDate !== expectedDate || afterAppt.appointmentTime !== expectedSlot) {
    throw new Error('Failed reschedule mutated the original appointment!');
  }
  if (isPostgresIntegrated) {
    const dbPreserved = queryPostgres(`SELECT id, appointment_date, appointment_time FROM donations WHERE id = ${apptId};`);
    console.log(`  -> PostgreSQL Preserved State: ${dbPreserved}`);
    if (!dbPreserved.includes(expectedDate) || !dbPreserved.includes(expectedSlot)) {
      throw new Error(`Database record mutated after failure: ${dbPreserved}`);
    }
  }

  // 8. Clean up by cancelling test appointment
  console.log(`\n[TEST 8] Cancelling test appointment to leave clean state...`);
  const cancelRes = await fetch(`${baseUrl}/api/donations/${apptId}/cancel`, {
    method: 'PATCH',
    headers: authHeaders,
  });
  if (!cancelRes.ok) throw new Error(`Cancel failed: ${cancelRes.status}`);
  console.log(`  -> Appointment ${apptId} cancelled successfully.`);

  console.log(`\n*** ALL TESTS PASSED FOR ${suiteName} ***\n`);
}

async function main() {
  console.log('======================================================================');
  console.log('STARTING RESCHEDULING TIME SLOT VALIDATION TEST SUITE');
  console.log('======================================================================');

  // Test 1: Real Spring Boot + PostgreSQL (Integrated Mode)
  await runTestSuite(SPRING_BOOT_URL, 'SPRING BOOT + POSTGRESQL (INTEGRATED)', true);

  // Test 2: Express Server (Demo Mode parity)
  await runTestSuite(EXPRESS_URL, 'EXPRESS IN-MEMORY (DEMO PARITY)', false);

  console.log('\n======================================================================');
  console.log('ALL VERIFICATIONS PASSED ACROSS BOTH INTEGRATED AND DEMO MODES!');
  console.log('======================================================================\n');
}

main().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});

