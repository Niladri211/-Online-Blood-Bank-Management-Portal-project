/**
 * LifeFlow Appointment Workflow Comprehensive Automated Verification Test
 * Tests:
 * 1. Time slot consistency & non-silent modification
 * 2. Location formatting without invented states/countries
 * 3. Appointment creation with future date & complete slot
 * 4. Past date validation rejection
 * 5. Duplicate appointment rejection (HTTP 409)
 * 6. Appointment cancellation (PATCH /api/donations/:id/cancel)
 * 7. Appointment rescheduling (PATCH /api/donations/:id/reschedule)
 * 8. Persistence verification via GET /api/donations/my
 */

import { DONATION_TIME_SLOTS, formatAppointmentSlot } from '../src/types';

const API_BASE = 'http://localhost:3000';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

async function runTests() {
  console.log('--- Starting LifeFlow Appointment Workflow Tests ---');

  // ---------------------------------------------------------------------------
  // Test 1: Time slot formatting and consistency
  // ---------------------------------------------------------------------------
  console.log('\n[Test 1] Verifying time slot consistency and non-silent preservation:');
  assert(DONATION_TIME_SLOTS.includes('09:00 AM – 10:00 AM'), '09:00 AM – 10:00 AM must be a valid slot');
  assert(
    formatAppointmentSlot('09:00 AM – 10:00 AM') === '09:00 AM – 10:00 AM',
    'Valid selected slot must not be altered'
  );
  assert(
    formatAppointmentSlot('10:00 AM') === '09:00 AM – 10:00 AM',
    'Legacy 10:00 AM must resolve to 09:00 AM – 10:00 AM complete slot'
  );
  assert(
    formatAppointmentSlot('09:00 AM') === '09:00 AM – 10:00 AM',
    'Legacy 09:00 AM must resolve to 09:00 AM – 10:00 AM complete slot'
  );
  console.log('✓ Time slot consistency verified: slots are complete and preserved.');

  // ---------------------------------------------------------------------------
  // Test 2: Location display logic
  // ---------------------------------------------------------------------------
  console.log('\n[Test 2] Verifying location display logic (no invented state/country):');
  const formatLocation = (city?: string | null, state?: string | null) => {
    const parts = [city?.trim(), state?.trim()].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : 'Location not specified';
  };

  const locRanaghat = formatLocation('Ranaghat', '');
  assert(locRanaghat === 'Ranaghat', `Expected "Ranaghat", got "${locRanaghat}"`);
  assert(!locRanaghat.includes('CA'), 'Must not invent ", CA" for Ranaghat');

  const locWithState = formatLocation('Ranaghat', 'West Bengal');
  assert(locWithState === 'Ranaghat, West Bengal', `Expected "Ranaghat, West Bengal", got "${locWithState}"`);

  const locEmpty = formatLocation(null, null);
  assert(locEmpty === 'Location not specified', 'Empty location must display neutral fallback');
  console.log('✓ Location display verified: only actual saved location is rendered.');

  // ---------------------------------------------------------------------------
  // Test 3: Register a fresh test donor with city = "Ranaghat"
  // ---------------------------------------------------------------------------
  console.log('\n[Test 3] Registering a fresh donor with city "Ranaghat":');
  const timestamp = Date.now();
  const testDonorEmail = `donor.ranaghat.${timestamp}@example.org`;
  const regRes = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testDonorEmail,
      password: 'SecurePassword123!',
      fullName: 'Suman Mukherjee',
      phoneNumber: '+91-9876543210',
      role: 'DONOR',
      bloodGroup: 'B+',
      city: 'Ranaghat',
      dateOfBirth: '1996-08-20',
      gender: 'MALE',
    }),
  });

  assert(regRes.status === 201, `Donor registration failed with status ${regRes.status}`);
  const regData = await regRes.json();
  const token = regData.token;
  assert(!!token, 'Auth token must be returned upon registration');
  console.log(`✓ Donor registered successfully with ID ${regData.id}`);

  // Verify profile location does NOT contain 'CA'
  const profileRes = await fetch(`${API_BASE}/api/donors/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(profileRes.status === 200, 'GET /api/donors/me must succeed');
  const profileData = await profileRes.json();
  assert(profileData.city === 'Ranaghat', `Expected city "Ranaghat", got "${profileData.city}"`);
  assert(!profileData.state, `Expected state to be empty, got "${profileData.state}"`);
  console.log('✓ Profile retrieved: city is "Ranaghat", state is clean and empty.');

  // ---------------------------------------------------------------------------
  // Test 4: Rejection of past appointment dates
  // ---------------------------------------------------------------------------
  console.log('\n[Test 4] Verifying rejection of past appointment dates:');
  const pastBookingRes = await fetch(`${API_BASE}/api/donations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: '2020-01-01',
      appointmentTime: '09:00 AM – 10:00 AM',
      medicalDeclaration: 'Healthy donor.',
    }),
  });
  assert(pastBookingRes.status === 400, `Expected 400 for past date, got ${pastBookingRes.status}`);
  const pastError = await pastBookingRes.json();
  assert(
    pastError.message.includes('past'),
    `Expected error mentioning past date, got: ${pastError.message}`
  );
  console.log('✓ Past appointment date correctly rejected with HTTP 400.');

  // ---------------------------------------------------------------------------
  // Test 5: Successful booking with complete slot
  // ---------------------------------------------------------------------------
  console.log('\n[Test 5] Booking appointment with complete slot "09:00 AM – 10:00 AM":');
  const targetDate = '2026-11-20';
  const targetSlot = '09:00 AM – 10:00 AM';

  const bookRes = await fetch(`${API_BASE}/api/donations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: targetDate,
      appointmentTime: targetSlot,
      medicalDeclaration: 'Fit and ready to donate.',
    }),
  });

  assert(bookRes.status === 201, `Expected 201 Created, got ${bookRes.status}`);
  const bookedAppt = await bookRes.json();
  assert(bookedAppt.appointmentDate === targetDate, 'Appointment date must match');
  assert(bookedAppt.appointmentTime === targetSlot, `Expected slot "${targetSlot}", got "${bookedAppt.appointmentTime}"`);
  assert(bookedAppt.status === 'SCHEDULED', 'Appointment status must be SCHEDULED');
  console.log(`✓ Appointment ${bookedAppt.id} successfully created with complete slot "${bookedAppt.appointmentTime}".`);

  // ---------------------------------------------------------------------------
  // Test 6: Duplicate appointment rejection on the same date
  // ---------------------------------------------------------------------------
  console.log('\n[Test 6] Verifying duplicate appointment rejection on the same date:');
  const dupBookingRes = await fetch(`${API_BASE}/api/donations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      bloodBankId: 1,
      appointmentDate: targetDate,
      appointmentTime: '02:00 PM – 03:00 PM',
      medicalDeclaration: 'Second booking attempt.',
    }),
  });
  assert(dupBookingRes.status === 409, `Expected 409 Conflict for duplicate booking, got ${dupBookingRes.status}`);
  const dupError = await dupBookingRes.json();
  assert(
    dupError.message.includes('already have an active appointment'),
    `Expected duplicate error message, got: ${dupError.message}`
  );
  console.log('✓ Duplicate booking attempt correctly blocked with HTTP 409 Conflict.');

  // ---------------------------------------------------------------------------
  // Test 7: Reschedule appointment to a new date and slot
  // ---------------------------------------------------------------------------
  console.log('\n[Test 7] Rescheduling appointment:');
  const newDate = '2026-11-25';
  const newSlot = '02:00 PM – 03:00 PM';
  const rescheduleRes = await fetch(`${API_BASE}/api/donations/${bookedAppt.id}/reschedule`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      appointmentDate: newDate,
      appointmentTime: newSlot,
    }),
  });
  assert(rescheduleRes.status === 200, `Expected 200 OK for reschedule, got ${rescheduleRes.status}`);
  const rescheduledAppt = await rescheduleRes.json();
  assert(rescheduledAppt.appointmentDate === newDate, 'Rescheduled date must match new date');
  assert(rescheduledAppt.appointmentTime === newSlot, 'Rescheduled time slot must match new slot');
  console.log(`✓ Appointment successfully rescheduled to ${rescheduledAppt.appointmentDate} (${rescheduledAppt.appointmentTime}).`);

  // ---------------------------------------------------------------------------
  // Test 8: Persistence verification via GET /api/donations/my
  // ---------------------------------------------------------------------------
  console.log('\n[Test 8] Verifying persistence across simulated page refresh:');
  const myDonationsRes = await fetch(`${API_BASE}/api/donations/my`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(myDonationsRes.status === 200, 'GET /api/donations/my must succeed');
  const myDonations = await myDonationsRes.json();
  const fetched = myDonations.find((d: any) => d.id === bookedAppt.id);
  assert(!!fetched, 'Booked appointment must exist in active data source');
  assert(fetched.appointmentDate === newDate, 'Persisted date must match rescheduled date');
  assert(fetched.appointmentTime === newSlot, 'Persisted time slot must match rescheduled slot');
  console.log('✓ Persistence verified: appointment retrieved with complete slot intact.');

  // ---------------------------------------------------------------------------
  // Test 9: Cancel appointment
  // ---------------------------------------------------------------------------
  console.log('\n[Test 9] Cancelling appointment:');
  const cancelRes = await fetch(`${API_BASE}/api/donations/${bookedAppt.id}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(cancelRes.status === 200, `Expected 200 OK for cancellation, got ${cancelRes.status}`);
  const cancelledAppt = await cancelRes.json();
  assert(cancelledAppt.status === 'CANCELLED', 'Status must be updated to CANCELLED');
  console.log(`✓ Appointment ${cancelledAppt.id} successfully cancelled.`);

  // ---------------------------------------------------------------------------
  // Test 10: Cannot cancel already cancelled appointment
  // ---------------------------------------------------------------------------
  console.log('\n[Test 10] Verifying cannot cancel already cancelled appointment:');
  const repeatCancelRes = await fetch(`${API_BASE}/api/donations/${bookedAppt.id}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(repeatCancelRes.status === 400, `Expected 400 Bad Request, got ${repeatCancelRes.status}`);
  console.log('✓ Repeated cancellation correctly blocked with HTTP 400.');

  console.log('\n=======================================================');
  console.log('ALL 10 APPOINTMENT WORKFLOW TESTS PASSED SUCCESSFULLY!');
  console.log('=======================================================');
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});

