/**
 * Comprehensive Verification Test Suite for LifeFlow Inventory Quarantine, Screening State Separation & Release/Discard Workflow
 * Verifies all requirements across both:
 * 1. Spring Boot 3.2 + PostgreSQL 15 (Port 8080)
 * 2. Express Server (Port 3000)
 */

async function runQuarantineTestSuite(baseUrl: string, label: string) {
  console.log(`\n======================================================================`);
  console.log(`[TEST SUITE] Inventory Quarantine & Screening State Workflow: ${label}`);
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
      // Non-JSON
    }
    return { status: res.status, ok: res.ok, data };
  }

  // --- Step 1: Authentication & Role Authorization ---
  console.log('--- Step 1: Authentication & Role Authorization ---');

  const donorLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  assert(donorLogin.status === 200 && !!donorLogin.data?.token, 'Donor login succeeds');
  const donorToken = donorLogin.data?.token;

  const staffLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff.redcross@lifeflow.org', password: 'Password@123' }),
  });
  assert(staffLogin.status === 200 && !!staffLogin.data?.token, 'Staff login succeeds');
  const staffToken = staffLogin.data?.token;

  // Donor cannot quarantine or discard units
  const donorQuarantineAttempt = await req('/api/inventory/units/1/status', {
    method: 'PATCH',
    body: JSON.stringify({ status: 'QUARANTINED', remarks: 'Unauthorized donor hold' }),
  }, donorToken);
  assert(donorQuarantineAttempt.status === 403, 'Donor is rejected with 403 Forbidden when attempting to quarantine units');

  // --- Step 2: Inward Unit with Unverified Assays Enters QUARANTINED (Pending Screening) ---
  console.log('\n--- Step 2: Unverified Pathogen Screening Enters QUARANTINE with Pending Screening Reason ---');
  const timestamp = Date.now();
  const testBarcodePending = `BU-TEST-PENDING-${timestamp}`;

  const unverifiedInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: testBarcodePending,
      bloodBankId: 1,
      bloodGroup: 'B+',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Quarantine Cold Vault Q-02',
      collectionDate: new Date().toISOString().slice(0, 10),
      hivTested: false,
      hbvTested: false,
      hcvTested: false,
      syphilisTested: false,
      malariaTested: false,
    }),
  }, staffToken);

  assert(unverifiedInward.status === 200 || unverifiedInward.status === 201, 'Inward unverified unit created successfully');
  const pendingUnit = unverifiedInward.data;
  assert(pendingUnit.status === 'QUARANTINED', `Unit status is QUARANTINED (actual: ${pendingUnit.status})`);
  assert(pendingUnit.screenedSafe === false, 'Unit screenedSafe is false');
  assert(
    !!pendingUnit.quarantineReason && pendingUnit.quarantineReason.includes('Pending'),
    `Quarantine reason indicates pending screening: '${pendingUnit.quarantineReason}'`
  );

  // --- Step 3: Quarantining a 5-Point Screened Safe Unit (Safety Hold) ---
  console.log('\n--- Step 3: Quarantining a Screened Safe Unit Separates Screening State from Inventory Status ---');
  const testBarcodeSafe = `BU-TEST-SAFE-${timestamp}`;

  // Inward a unit that is 5-point screened safe
  const verifiedInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: testBarcodeSafe,
      bloodBankId: 1,
      bloodGroup: 'O+',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Cold Storage Vault A-10',
      collectionDate: new Date().toISOString().slice(0, 10),
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);

  assert(verifiedInward.status === 200 || verifiedInward.status === 201, 'Verified unit created successfully in AVAILABLE stock');
  const safeUnit = verifiedInward.data;
  assert(safeUnit.status === 'AVAILABLE', 'Initial status is AVAILABLE');
  assert(safeUnit.screenedSafe === true, 'Initial screenedSafe is true');

  // Place this unit into Quarantine for a Safety Hold (e.g. cold-chain temperature excursion)
  const safetyHoldReason = 'Safety Hold: Cold-chain storage temperature anomaly (Excursion to 8C)';
  const quarantineRes = await req(`/api/inventory/units/${safeUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'QUARANTINED',
      quarantineReason: safetyHoldReason,
      remarks: safetyHoldReason,
    }),
  }, staffToken);

  assert(quarantineRes.status === 200, 'Staff places unit into QUARANTINE safety hold (HTTP 200)');
  const heldUnit = quarantineRes.data;
  assert(heldUnit.status === 'QUARANTINED', `Inventory status updated to QUARANTINED (actual: ${heldUnit.status})`);
  assert(
    heldUnit.screenedSafe === true,
    'CRITICAL: screenedSafe remains true for unit on safety hold (Screening status is separated from inventory status)'
  );
  assert(
    heldUnit.quarantineReason === safetyHoldReason,
    `Quarantine reason correctly saved: '${heldUnit.quarantineReason}'`
  );

  // --- Step 4: Verify Persistence of Quarantine Status & Reason ---
  console.log('\n--- Step 4: Verification of Persistence on Refresh Stock ---');
  const inventoryListRes = await req('/api/inventory', { method: 'GET' }, staffToken);
  assert(inventoryListRes.status === 200, 'GET /api/inventory succeeds');
  const persistedHeldUnit = (inventoryListRes.data as any[]).find((u) => u.unitBarcode === testBarcodeSafe);
  assert(!!persistedHeldUnit, 'Unit found in persisted inventory');
  assert(persistedHeldUnit?.status === 'QUARANTINED', 'Persisted status is QUARANTINED');
  assert(persistedHeldUnit?.screenedSafe === true, 'Persisted screenedSafe is true');
  assert(
    persistedHeldUnit?.quarantineReason === safetyHoldReason,
    `Persisted quarantineReason matches: '${persistedHeldUnit?.quarantineReason}'`
  );

  // --- Step 5: Verify & Release Safety Hold Clears Quarantine Reason ---
  console.log('\n--- Step 5: Verify & Release Clears Quarantine Reason and Returns Unit to AVAILABLE ---');
  const releaseRes = await req(`/api/inventory/units/${safeUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'AVAILABLE',
      remarks: 'Safety hold cleared following temperature verification log audit',
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);

  assert(releaseRes.status === 200, 'Staff releases unit from safety hold (HTTP 200)');
  const releasedUnit = releaseRes.data;
  assert(releasedUnit.status === 'AVAILABLE', 'Status restored to AVAILABLE');
  assert(releasedUnit.screenedSafe === true, 'screenedSafe is true');
  assert(
    releasedUnit.quarantineReason === null || releasedUnit.quarantineReason === undefined,
    'Quarantine reason is cleared (null) after release to available stock'
  );

  // --- Step 6: Verify Regulatory Guard: Cannot Release Quarantined Unit with Incomplete Assays ---
  console.log('\n--- Step 6: Release Incomplete Screening Unit without Clearance is Rejected ---');
  const badReleaseRes = await req(`/api/inventory/units/${pendingUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'AVAILABLE',
      remarks: 'Attempt release without confirming assays',
    }),
  }, staffToken);
  assert(
    badReleaseRes.status === 400 || !badReleaseRes.ok,
    'Server rejects release to AVAILABLE when pathogen screening assays are incomplete (HTTP 400)'
  );

  // --- Step 7: Discard Workflow & Terminal State Guard ---
  console.log('\n--- Step 7: Discard Workflow & Terminal State Protection ---');
  const discardReason = 'Biohazard: Confirmed Pathogen Reactive / Hemolyzed Unit';
  const discardRes = await req(`/api/inventory/units/${pendingUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'DISCARDED',
      remarks: discardReason,
      quarantineReason: discardReason,
    }),
  }, staffToken);

  assert(discardRes.status === 200, 'Unit marked as DISCARDED successfully');
  assert(discardRes.data?.status === 'DISCARDED', 'Unit status is DISCARDED');
  assert(
    discardRes.data?.quarantineReason?.includes('Biohazard') || discardRes.data?.quarantineReason?.includes('Discarded'),
    `Discard disposal reason recorded: '${discardRes.data?.quarantineReason}'`
  );

  // Attempt to transition discarded unit back to AVAILABLE (Terminal Guard)
  const invalidTransition = await req(`/api/inventory/units/${pendingUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'AVAILABLE',
      remarks: 'Attempt invalid un-discard',
    }),
  }, staffToken);
  assert(
    invalidTransition.status === 400 || !invalidTransition.ok,
    'Terminal State Guard: Modifying a permanently DISCARDED unit is strictly blocked'
  );

  // --- Step 8: Transaction Audit Trail Log ---
  console.log('\n--- Step 8: Inventory Transactions Audit Trail ---');
  const txRes = await req('/api/inventory/transactions', { method: 'GET' }, staffToken);
  assert(txRes.status === 200, 'GET /api/inventory/transactions returns HTTP 200');
  const txList = txRes.data as any[];
  assert(Array.isArray(txList) && txList.length > 0, 'Transaction list contains records');
  const safeUnitTx = txList.filter((t) => t.unitBarcode === testBarcodeSafe);
  assert(safeUnitTx.length >= 2, `Transactions recorded for safety-hold unit (found: ${safeUnitTx.length})`);

  console.log(`\n----------------------------------------------------------------------`);
  console.log(`[RESULTS] ${label}: ${passed} passed, ${failed} failed`);
  console.log(`----------------------------------------------------------------------\n`);

  if (failed > 0) {
    throw new Error(`${failed} tests failed in ${label}`);
  }
}

async function main() {
  console.log('LifeFlow Inventory Quarantine & Screening Separation Comprehensive Verification');
  console.log('Testing Spring Boot Backend (Port 8080) and Express Server (Port 3000)...\n');

  try {
    await runQuarantineTestSuite('http://localhost:8080', 'Spring Boot 3.2 + PostgreSQL');
    await runQuarantineTestSuite('http://localhost:3000', 'Express Demo Server');
    console.log('\n======================================================================');
    console.log('ALL INVENTORY QUARANTINE & SCREENING SEPARATION TESTS PASSED SUCCESSFULLY!');
    console.log('======================================================================\n');
  } catch (err: any) {
    console.error('Test execution failed:', err.message);
    process.exit(1);
  }
}

main();

