/**
 * Comprehensive Verification Test Suite for LifeFlow Blood Bank Lab Tech Stock Inventory & Inward Entry Workflow
 * Verifies all 12 user requirements across both:
 * 1. Spring Boot 3.2 + PostgreSQL 15 (Port 8080)
 * 2. Express Server (Port 3000)
 */

async function runInventoryTestSuite(baseUrl: string, label: string) {
  console.log(`\n======================================================================`);
  console.log(`[TEST SUITE] Stock Inventory & Inward Blood Unit Workflow: ${label}`);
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
      // Not JSON
    }
    return { status: res.status, ok: res.ok, data };
  }

  // --- Step 1: Authorization & Role Enforcement (Req 9) ---
  console.log('--- Step 1: Authorization & Role Enforcement ---');

  // 1.1 Unauthenticated POST /api/inventory/units
  const unauthPost = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({ bloodBankId: 1, bloodGroup: 'O+', componentType: 'PACKED_RBC', storageLocation: 'Vault A' }),
  });
  assert(unauthPost.status === 401 || unauthPost.status === 403, 'Unauthenticated POST /api/inventory/units is rejected (401/403)');

  // 1.2 Unauthenticated PATCH /api/inventory/units/1/status
  const unauthPatch = await req('/api/inventory/units/1/status', {
    method: 'PATCH',
    body: JSON.stringify({ status: 'AVAILABLE', remarks: 'Unauthorized' }),
  });
  assert(unauthPatch.status === 401 || unauthPatch.status === 403, 'Unauthenticated PATCH /api/inventory/units/1/status is rejected (401/403)');

  // 1.3 Login as DONOR (Alex Chen)
  const donorLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  assert(donorLogin.status === 200 && !!donorLogin.data?.token, 'Donor login succeeds');
  const donorToken = donorLogin.data?.token;

  // 1.4 DONOR role forbidden from inwarding units
  const donorInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({ bloodBankId: 1, bloodGroup: 'O+', componentType: 'PACKED_RBC', storageLocation: 'Vault A' }),
  }, donorToken);
  assert(donorInward.status === 403, 'DONOR role is forbidden (403) from creating inventory units');

  // 1.5 DONOR role forbidden from changing unit status
  const donorPatch = await req('/api/inventory/units/1/status', {
    method: 'PATCH',
    body: JSON.stringify({ status: 'AVAILABLE' }),
  }, donorToken);
  assert(donorPatch.status === 403, 'DONOR role is forbidden (403) from modifying unit status');

  // 1.6 Login as Staff (Elena Rostova - Lab Technologist)
  const staffLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff.redcross@lifeflow.org', password: 'Password@123' }),
  });
  assert(staffLogin.status === 200 && !!staffLogin.data?.token, 'Staff login succeeds');
  const staffToken = staffLogin.data?.token;

  // --- Step 2: Input Validation (Req 3) ---
  console.log('\n--- Step 2: Input & Field Validation ---');

  // 2.1 Invalid blood group
  const badBgRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      bloodGroup: 'INVALID_GROUP',
      componentType: 'PACKED_RBC',
      storageLocation: 'Vault A',
      collectionDate: new Date().toISOString().slice(0, 10),
    }),
  }, staffToken);
  assert(badBgRes.status === 400, 'Rejects invalid blood group with HTTP 400');

  // 2.2 Missing storage location
  const noLocRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      bloodGroup: 'O+',
      componentType: 'PACKED_RBC',
      storageLocation: '   ',
      collectionDate: new Date().toISOString().slice(0, 10),
    }),
  }, staffToken);
  assert(noLocRes.status === 400, 'Rejects blank storage location vault with HTTP 400');

  // --- Step 3: Pathogen Screening Initialization & Quarantine (Req 2 & 7) ---
  console.log('\n--- Step 3: Unverified Pathogen Screening Enters QUARANTINE ---');
  const timestamp = Date.now();
  const testBarcodeQuarantine = `BU-TEST-QUAR-${timestamp}`;

  const unverifiedInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: testBarcodeQuarantine,
      bloodBankId: 1,
      bloodGroup: 'A+',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Quarantine Cold Vault Q-01',
      collectionDate: new Date().toISOString().slice(0, 10),
      // All pathogen assays initialized unverified/false
      hivTested: false,
      hbvTested: false,
      hcvTested: false,
      syphilisTested: false,
      malariaTested: false,
    }),
  }, staffToken);
  assert(unverifiedInward.status === 200 || unverifiedInward.status === 201, 'Unit with unverified screening created successfully');
  const quarUnit = unverifiedInward.data;
  assert(quarUnit.status === 'QUARANTINED', `Unit status is QUARANTINED (actual: ${quarUnit.status})`);
  assert(quarUnit.screenedSafe === false, 'Unit screenedSafe is false');
  assert(quarUnit.unitBarcode === testBarcodeQuarantine, `Barcode matches supplied test barcode: ${quarUnit.unitBarcode}`);

  // Verify quarantined unit does NOT enter available allocation stock
  const availRes = await req('/api/inventory/availability?bloodGroup=A+', { method: 'GET' });
  assert(availRes.status === 200, 'Availability endpoint responds 200');
  const isAvailableInStock = (availRes.data?.units || []).some((u: any) => u.unitBarcode === testBarcodeQuarantine);
  assert(!isAvailableInStock, 'QUARANTINED unit does NOT appear in available stock for patient reservation (Req 7)');

  // --- Step 4: Server-Side Barcode Generation & Duplicate Prevention (Req 4) ---
  console.log('\n--- Step 4: Server Barcode Generation & Duplicate Rejection ---');

  // 4.1 Auto-generate barcode when omitted
  const autoBarcodeRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      bloodGroup: 'B-',
      componentType: 'WHOLE_BLOOD',
      volumeMl: 450,
      storageLocation: 'Vault B-02',
      collectionDate: new Date().toISOString().slice(0, 10),
      hivTested: false,
    }),
  }, staffToken);
  assert(autoBarcodeRes.status === 200 || autoBarcodeRes.status === 201, 'Server accepts unit without barcode');
  const generatedBarcode = autoBarcodeRes.data?.unitBarcode;
  assert(!!generatedBarcode && generatedBarcode.startsWith('BU-'), `Server generated unique barcode: ${generatedBarcode}`);

  // 4.2 Reject duplicate barcode
  const dupRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: testBarcodeQuarantine, // Duplicate of step 3
      bloodBankId: 1,
      bloodGroup: 'A+',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Vault A',
      collectionDate: new Date().toISOString().slice(0, 10),
    }),
  }, staffToken);
  assert(dupRes.status === 400 || dupRes.status === 409, `Duplicate unit barcode correctly rejected with HTTP 400/409 (status: ${dupRes.status})`);

  // --- Step 5: Inwarding Unit With Verified Screening Directly to Stock ---
  console.log('\n--- Step 5: Inward Verified Unit Directly into AVAILABLE Stock ---');
  const testBarcodeAvailable = `BU-TEST-AVAIL-${timestamp}`;

  const verifiedInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: testBarcodeAvailable,
      bloodBankId: 1,
      bloodGroup: 'O-',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Cold Storage Vault A-14',
      collectionDate: new Date().toISOString().slice(0, 10),
      // All 5 assays confirmed negative by staff
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);
  assert(verifiedInward.status === 200 || verifiedInward.status === 201, 'Verified unit created successfully');
  const availUnit = verifiedInward.data;
  assert(availUnit.status === 'AVAILABLE', `Unit status is AVAILABLE (actual: ${availUnit.status})`);
  assert(availUnit.screenedSafe === true, 'Unit screenedSafe is true');

  // Verify it appears in available stock
  const availAfter = await req('/api/inventory/availability?bloodGroup=O-', { method: 'GET' });
  const foundInAvail = (availAfter.data?.units || []).some((u: any) => u.unitBarcode === testBarcodeAvailable);
  assert(foundInAvail, 'Verified unit is immediately available for patient allocation in live stock');

  // --- Step 6: Transitioning Quarantined Unit to AVAILABLE (Release to Stock) ---
  console.log('\n--- Step 6: Quarantine Clearance & Release Workflow ---');

  // 6.1 Attempt to release quarantined unit WITHOUT confirmed 5-point pathogen clearance
  const badRelease = await req(`/api/inventory/units/${quarUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'AVAILABLE', remarks: 'Attempt release without testing' }),
  }, staffToken);
  assert(badRelease.status === 400 || !badRelease.ok, 'Rejects release to AVAILABLE when 5-point pathogen screening is incomplete');

  // 6.2 Confirm all 5 assays and release quarantined unit
  const goodRelease = await req(`/api/inventory/units/${quarUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'AVAILABLE',
      remarks: 'Lab technologist verified all 5 pathogen assays non-reactive',
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);
  assert(goodRelease.status === 200, 'Staff confirms 5-point clearance and releases unit to AVAILABLE (HTTP 200)');
  assert(goodRelease.data?.status === 'AVAILABLE', `Unit status transitioned to AVAILABLE (actual: ${goodRelease.data?.status})`);
  assert(goodRelease.data?.screenedSafe === true, 'Unit screenedSafe updated to true');

  // --- Step 7: Terminal State & Invalid State Transitions (Req 6 & 10) ---
  console.log('\n--- Step 7: Terminal State & Invalid Transition Guards ---');

  // 7.1 Discard unit
  const discardRes = await req(`/api/inventory/units/${quarUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'DISCARDED', remarks: 'Biohazard discard demonstration' }),
  }, staffToken);
  assert(discardRes.status === 200, 'Staff marks unit as DISCARDED');
  assert(discardRes.data?.status === 'DISCARDED', 'Unit status updated to DISCARDED');

  // 7.2 Attempt to modify already DISCARDED unit
  const reModifyDiscarded = await req(`/api/inventory/units/${quarUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'AVAILABLE', remarks: 'Attempt un-discard' }),
  }, staffToken);
  assert(reModifyDiscarded.status === 400 || !reModifyDiscarded.ok, 'Modifying an already DISCARDED unit is rejected (Terminal State Guard)');

  // --- Step 8: Refresh Stock & Inventory Counts Parity (Req 8) ---
  console.log('\n--- Step 8: Dashboard Stock Counts & Persistence Parity ---');
  const allInventoryRes = await req('/api/inventory', { method: 'GET' }, staffToken);
  assert(allInventoryRes.status === 200 && Array.isArray(allInventoryRes.data), 'Staff retrieves full inventory list');
  const unitsList = allInventoryRes.data;

  const countAvailable = unitsList.filter((u: any) => u.status === 'AVAILABLE').length;
  const countQuarantined = unitsList.filter((u: any) => u.status === 'QUARANTINED').length;
  const countReserved = unitsList.filter((u: any) => u.status === 'RESERVED').length;
  const countDiscarded = unitsList.filter((u: any) => u.status === 'DISCARDED').length;

  console.log(`    Live stock counts: Available=${countAvailable}, Quarantined=${countQuarantined}, Reserved=${countReserved}, Discarded=${countDiscarded}`);
  assert(countAvailable >= 1, `Persisted inventory has available units (found: ${countAvailable})`);
  assert(countDiscarded >= 1, `Persisted inventory has discarded units (found: ${countDiscarded})`);

  // --- Step 9: Movement Audit Trail (Req 5 & 10) ---
  console.log('\n--- Step 9: Movement Transactions Audit Trail ---');
  const txRes = await req('/api/inventory/transactions', { method: 'GET' }, staffToken);
  console.log('txRes status:', txRes.status, 'data:', JSON.stringify(txRes.data));
  assert(txRes.status === 200, 'Staff retrieves inventory movement audit log');
  const txList = Array.isArray(txRes.data) ? txRes.data : txRes.data?.content || [];
  assert(txList.length >= 3, `Transactions logged in persistent storage (found: ${txList.length})`);

  // Check that inward and status update transactions exist
  const hasInwardTx = txList.some((t: any) => t.transactionType === 'INWARD_DONATION');
  const hasDiscardTx = txList.some((t: any) => t.transactionType === 'DISCARDED');
  assert(hasInwardTx, 'Audit trail contains INWARD_DONATION transactions');
  assert(hasDiscardTx, 'Audit trail contains DISCARDED transactions');

  // Summary
  console.log(`\n----------------------------------------------------------------------`);
  console.log(`[RESULTS] ${label}: ${passed} passed, ${failed} failed`);
  console.log(`----------------------------------------------------------------------\n`);

  if (failed > 0) {
    throw new Error(`Test suite failed for ${label}: ${failed} failures.`);
  }
}

async function main() {
  console.log('LifeFlow Lab Tech Stock Inventory & Inward Workflow Comprehensive Verification');
  console.log('Testing both Spring Boot Backend (Port 8080) and Express Server (Port 3000)...\n');

  try {
    // 1. Run against Spring Boot 3.2 + PostgreSQL 15
    await runInventoryTestSuite('http://localhost:8080', 'Spring Boot 3.2 + PostgreSQL');

    // 2. Run against Express Server
    await runInventoryTestSuite('http://localhost:3000', 'Express Server (Port 3000)');

    console.log('\n======================================================================');
    console.log('ALL INVENTORY & INWARD WORKFLOW VERIFICATION TESTS PASSED SUCCESSFULLY!');
    console.log('======================================================================\n');
    process.exit(0);
  } catch (err: any) {
    console.error('\nVerification failed:', err.message);
    process.exit(1);
  }
}

main();
