/**
 * End-to-End Verification Test Suite for LifeFlow Inward Blood Unit Demo / Synthetic Data Mode
 * Verifies academic testing workflow across:
 * 1. Spring Boot 3.2 + PostgreSQL 15 (Port 8080)
 * 2. Express Server (Port 3000)
 */

interface BloodUnitResponse {
  id: number;
  unitBarcode: string;
  bloodGroup: string;
  componentType: string;
  volumeMl: number;
  status: string;
  quarantineReason: string | null;
  screenedSafe: boolean;
  hivTested: boolean;
  hbvTested: boolean;
  hcvTested: boolean;
  syphilisTested: boolean;
  malariaTested: boolean;
  isDemo?: boolean;
}

async function runDemoInwardTestSuite(baseUrl: string, label: string) {
  console.log(`\n======================================================================`);
  console.log(`[TEST SUITE] Inward Blood Unit Demo / Synthetic Data Mode: ${label}`);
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

  // --- Step 1: Authentication & Authorization ---
  console.log('--- Step 1: Authentication & Authorization ---');
  const staffLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff.redcross@lifeflow.org', password: 'Password@123' }),
  });
  assert(staffLogin.status === 200 && !!staffLogin.data?.token, 'Staff authentication succeeds');
  const staffToken = staffLogin.data?.token;

  const donorLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'donor.alex@example.org', password: 'Password@123' }),
  });
  assert(donorLogin.status === 200 && !!donorLogin.data?.token, 'Donor authentication succeeds');
  const donorToken = donorLogin.data?.token;

  // Donor cannot inward demo units
  const donorInward = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      bloodGroup: 'O-',
      componentType: 'PACKED_RBC',
      isDemo: true,
      storageLocation: 'Academic Vault',
    }),
  }, donorToken);
  assert(donorInward.status === 403, 'Unauthorized donor cannot inward demo units (403 Forbidden)');

  // --- Step 2: Inward Synthetic Demo Unit with Auto-Generated Barcode ---
  console.log('\n--- Step 2: Register Synthetic Demo Unit with Auto-Generated Barcode ---');
  const demoInwardRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      bloodBankId: 1,
      bloodGroup: 'O-',
      componentType: 'PACKED_RBC',
      volumeMl: 450,
      storageLocation: 'Academic Simulation Vault DEMO-01',
      collectionDate: new Date().toISOString().slice(0, 10),
      isDemo: true,
      // Even if assays are passed as true, demo mode must force unverified
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);

  assert(demoInwardRes.status === 200 || demoInwardRes.status === 201, 'Demo unit registered successfully');
  const demoUnit: BloodUnitResponse = demoInwardRes.data;

  assert(
    !!demoUnit.unitBarcode && demoUnit.unitBarcode.startsWith('DEMO-SYNTH-'),
    `Auto-generated barcode has DEMO-SYNTH- prefix (actual: ${demoUnit.unitBarcode})`
  );
  assert(
    demoUnit.status === 'QUARANTINED',
    `Demo unit status is strictly QUARANTINED (actual: ${demoUnit.status})`
  );
  assert(
    demoUnit.screenedSafe === false,
    'Demo unit screenedSafe is false (cannot be cleared for transfusion)'
  );
  assert(
    demoUnit.hivTested === false &&
    demoUnit.hbvTested === false &&
    demoUnit.hcvTested === false &&
    demoUnit.syphilisTested === false &&
    demoUnit.malariaTested === false,
    'Demo unit pathogen assays are strictly initialized UNVERIFIED (false)'
  );
  assert(
    demoUnit.isDemo === true,
    'Demo unit response explicitly contains isDemo: true flag'
  );
  assert(
    !!demoUnit.quarantineReason && demoUnit.quarantineReason.includes('Academic Demonstration'),
    `Quarantine reason documents Academic Demonstration: '${demoUnit.quarantineReason}'`
  );

  // --- Step 3: Custom Barcode Demo Registration & Duplicate Prevention ---
  console.log('\n--- Step 3: Custom Barcode Demo Registration & Duplicate Prevention ---');
  const customBarcode = `DEMO-CUSTOM-VIVA-${Date.now()}`;
  const customDemoRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: customBarcode,
      bloodBankId: 1,
      bloodGroup: 'AB-',
      componentType: 'WHOLE_BLOOD',
      volumeMl: 450,
      storageLocation: 'Academic Simulation Vault DEMO-02',
      collectionDate: new Date().toISOString().slice(0, 10),
      isDemo: true,
    }),
  }, staffToken);

  assert(customDemoRes.status === 200 || customDemoRes.status === 201, 'Custom barcode demo unit registered successfully');
  const customUnit: BloodUnitResponse = customDemoRes.data;
  assert(customUnit.unitBarcode === customBarcode, `Barcode matches supplied value: ${customUnit.unitBarcode}`);
  assert(customUnit.isDemo === true, 'Custom barcode demo unit recognized as isDemo');
  assert(customUnit.status === 'QUARANTINED', 'Custom demo unit placed in QUARANTINED');

  // Attempt duplicate barcode registration
  const duplicateRes = await req('/api/inventory/units', {
    method: 'POST',
    body: JSON.stringify({
      unitBarcode: customBarcode,
      bloodBankId: 1,
      bloodGroup: 'AB-',
      componentType: 'WHOLE_BLOOD',
      volumeMl: 450,
      storageLocation: 'Academic Simulation Vault DEMO-02',
      isDemo: true,
    }),
  }, staffToken);
  assert(
    duplicateRes.status === 400 || duplicateRes.status === 409,
    `Duplicate barcode submission is rejected with 400 or 409 (actual: ${duplicateRes.status})`
  );

  // --- Step 4: Regulatory Transfusion Safeguard: Block Release to AVAILABLE Stock ---
  console.log('\n--- Step 4: Regulatory Transfusion Safeguard (Block Release to AVAILABLE) ---');
  const releaseAttempt = await req(`/api/inventory/units/${demoUnit.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: 'AVAILABLE',
      remarks: 'Attempting illegal release of demo unit to clinical inventory',
      hivTested: true,
      hbvTested: true,
      hcvTested: true,
      syphilisTested: true,
      malariaTested: true,
    }),
  }, staffToken);

  assert(
    releaseAttempt.status === 400 || releaseAttempt.status === 500,
    `Release of synthetic demo unit to AVAILABLE stock is strictly blocked (actual status: ${releaseAttempt.status})`
  );
  assert(
    releaseAttempt.data?.message?.includes('Synthetic') || releaseAttempt.data?.message?.includes('violation'),
    `Rejection message clearly details academic/synthetic isolation safeguard: '${releaseAttempt.data?.message}'`
  );

  // --- Step 5: Inventory Listing Distinction & Labeling ---
  console.log('\n--- Step 5: Inventory Listing Distinction & Labeling ---');
  const inventoryListRes = await req('/api/inventory', {}, staffToken);
  assert(inventoryListRes.status === 200 && Array.isArray(inventoryListRes.data), 'GET /api/inventory succeeds');
  const list: BloodUnitResponse[] = inventoryListRes.data;

  const fetchedDemo = list.find((u) => u.unitBarcode === demoUnit.unitBarcode);
  assert(!!fetchedDemo, `Demo unit ${demoUnit.unitBarcode} found in inventory listing`);
  assert(fetchedDemo?.isDemo === true, 'Inventory list maps isDemo: true for synthetic unit');
  assert(fetchedDemo?.screenedSafe === false, 'Inventory list ensures screenedSafe: false for demo unit');
  assert(fetchedDemo?.status === 'QUARANTINED', 'Inventory list preserves QUARANTINED status');

  console.log(`\n----------------------------------------------------------------------`);
  console.log(`[RESULTS] ${label}: ${passed} passed, ${failed} failed`);
  console.log(`======================================================================\n`);
  return { passed, failed };
}

async function main() {
  console.log('Starting LifeFlow Demo / Synthetic Data Workflow Test Verification...\n');

  // Test against Express Server (Port 3000)
  const expressResults = await runDemoInwardTestSuite('http://localhost:3000', 'Express Server (Port 3000)');

  // Test against Spring Boot 3.2 Backend (Port 8080)
  let springResults = { passed: 0, failed: 0 };
  try {
    const healthCheck = await fetch('http://localhost:8080/api/inventory');
    if (healthCheck.ok || healthCheck.status === 401 || healthCheck.status === 403) {
      springResults = await runDemoInwardTestSuite('http://localhost:8080', 'Spring Boot 3.2 + PostgreSQL (Port 8080)');
    } else {
      console.warn('Spring Boot backend not responding on 8080; skipping Spring Boot test.');
    }
  } catch (e: any) {
    console.warn(`Spring Boot backend on 8080 not reachable: ${e.message}`);
  }

  const totalPassed = expressResults.passed + springResults.passed;
  const totalFailed = expressResults.failed + springResults.failed;

  console.log(`======================================================================`);
  console.log(`[TOTAL RESULTS] ${totalPassed} passed, ${totalFailed} failed across all targets`);
  console.log(`======================================================================`);

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Test run failed with error:', err);
  process.exit(1);
});
