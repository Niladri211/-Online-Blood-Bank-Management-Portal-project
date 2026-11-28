import React, { useState } from 'react';
import { Database, Server, Layers, FileCode, Download, CheckCircle2, Copy, BookOpen } from 'lucide-react';

interface TechDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TechDocsModal: React.FC<TechDocsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'architecture' | 'er_diagram' | 'apis' | 'migrations' | 'run_guide'>('architecture');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const downloadPostmanCollection = () => {
    const postmanJson = {
      info: {
        name: 'LifeFlow Blood Bank Management Portal APIs',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
        description: 'B.Tech CSE Final Year Project REST API Collection for Postman Testing',
      },
      item: [
        {
          name: 'Authentication',
          item: [
            {
              name: 'Login - Admin / Staff / Donor',
              request: {
                method: 'POST',
                header: [{ key: 'Content-Type', value: 'application/json' }],
                body: { mode: 'raw', raw: '{\n  "email": "admin@lifeflow.org",\n  "password": "Password@123"\n}' },
                url: { raw: 'http://localhost:3000/api/auth/login' },
              },
            },
            {
              name: 'Register User',
              request: {
                method: 'POST',
                header: [{ key: 'Content-Type', value: 'application/json' }],
                body: { mode: 'raw', raw: '{\n  "email": "new.donor@example.org",\n  "password": "Password@123",\n  "fullName": "Jane Doe",\n  "phoneNumber": "+1-555-0199",\n  "role": "DONOR",\n  "bloodGroup": "O+"\n}' },
                url: { raw: 'http://localhost:3000/api/auth/register' },
              },
            },
          ],
        },
        {
          name: 'Inventory & Availability',
          item: [
            {
              name: 'Search Availability Matrix',
              request: {
                method: 'GET',
                url: { raw: 'http://localhost:3000/api/inventory/availability?bloodGroup=O-&componentType=PACKED_RBC' },
              },
            },
            {
              name: 'Inward Blood Unit Entry',
              request: {
                method: 'POST',
                header: [
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'Authorization', value: 'Bearer {{token}}' },
                ],
                body: {
                  mode: 'raw',
                  raw: '{\n  "unitBarcode": "BU-METRO-9988",\n  "bloodBankId": 1,\n  "bloodGroup": "O-",\n  "componentType": "PACKED_RBC",\n  "volumeMl": 450,\n  "collectionDate": "2026-10-28",\n  "storageLocation": "Cold Vault A-01"\n}',
                },
                url: { raw: 'http://localhost:3000/api/inventory/units' },
              },
            },
          ],
        },
        {
          name: 'Blood Requests & Allocation',
          item: [
            {
              name: 'Submit Requisition',
              request: {
                method: 'POST',
                header: [
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'Authorization', value: 'Bearer {{token}}' },
                ],
                body: {
                  mode: 'raw',
                  raw: '{\n  "patientName": "Robert Miller",\n  "bloodGroup": "O-",\n  "componentType": "PACKED_RBC",\n  "unitsRequested": 2,\n  "urgencyLevel": "CRITICAL_EMERGENCY",\n  "reason": "Emergency cardiovascular surgical protocol",\n  "hospitalId": 1\n}',
                },
                url: { raw: 'http://localhost:3000/api/requests' },
              },
            },
            {
              name: 'Atomic Unit Reservation',
              request: {
                method: 'POST',
                header: [
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'Authorization', value: 'Bearer {{token}}' },
                ],
                body: { mode: 'raw', raw: '{\n  "bloodUnitIds": [1, 2]\n}' },
                url: { raw: 'http://localhost:3000/api/requests/1/reservations' },
              },
            },
            {
              name: 'Official Blood Unit Issuance',
              request: {
                method: 'POST',
                header: [
                  { key: 'Content-Type', value: 'application/json' },
                  { key: 'Authorization', value: 'Bearer {{token}}' },
                ],
                body: { mode: 'raw', raw: '{\n  "bloodUnitIds": [1, 2],\n  "crossMatchNotes": "Major & minor cross-match verified compatible."\n}' },
                url: { raw: 'http://localhost:3000/api/requests/1/issue' },
              },
            },
          ],
        },
      ],
    };

    const blob = new Blob([JSON.stringify(postmanJson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'LifeFlow-BloodBank-Postman-Collection.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-600 rounded-lg text-white">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">B.Tech Project Technical Architecture &amp; Specification</h2>
              <p className="text-xs text-slate-300">
                Spring Boot 3.x • PostgreSQL 15+ • React 19 • JWT Security • Concurrency Locks
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={downloadPostmanCollection}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download Postman Collection
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors ml-2"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2 text-xs font-medium">
          {[
            { id: 'architecture', label: 'Layered Architecture', icon: Server },
            { id: 'er_diagram', label: 'Database ER Diagram', icon: Database },
            { id: 'apis', label: 'REST API Contracts', icon: FileCode },
            { id: 'migrations', label: 'Flyway Migrations (SQL)', icon: BookOpen },
            { id: 'run_guide', label: 'Local Run & Setup Guide', icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-3 px-3 border-b-2 transition-colors ${
                  active
                    ? 'border-red-600 text-red-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm text-slate-700 leading-relaxed">
          {activeTab === 'architecture' && (
            <div className="space-y-6">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                <h3 className="text-base font-bold text-slate-900 mb-2">High-Level Architecture &amp; Design Patterns</h3>
                <p className="text-xs text-slate-600 mb-4">
                  The portal implements a production-grade 3-Tier Layered Architecture with clear separation of concerns,
                  Spring Security JWT stateless authentication, optimistic &amp; pessimistic concurrency control for blood stock,
                  and an immutable audit trail.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                    <span className="font-bold text-red-700 block mb-1">Presentation Layer</span>
                    <ul className="space-y-1 text-slate-600">
                      <li>• React 19 + TypeScript + Vite</li>
                      <li>• Tailwind CSS modular styling</li>
                      <li>• 5 Role-based Dashboards</li>
                      <li>• Reactive state &amp; Axios/Fetch client</li>
                    </ul>
                  </div>

                  <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                    <span className="font-bold text-blue-700 block mb-1">Security &amp; API Layer</span>
                    <ul className="space-y-1 text-slate-600">
                      <li>• Spring Security 6 / JWT Filter</li>
                      <li>• Stateless Bearer Tokens</li>
                      <li>• Role-Based Access Control (@PreAuthorize)</li>
                      <li>• Global Exception Handler (@ControllerAdvice)</li>
                    </ul>
                  </div>

                  <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                    <span className="font-bold text-amber-700 block mb-1">Service &amp; Business Logic</span>
                    <ul className="space-y-1 text-slate-600">
                      <li>• Atomic Inventory Allocation</li>
                      <li>• Pessimistic Locking on Units</li>
                      <li>• Strict Request State Machine</li>
                      <li>• Automated Component Expiry Logic</li>
                    </ul>
                  </div>

                  <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
                    <span className="font-bold text-emerald-700 block mb-1">Persistence Layer</span>
                    <ul className="space-y-1 text-slate-600">
                      <li>• PostgreSQL Relational Database</li>
                      <li>• Spring Data JPA &amp; Hibernate</li>
                      <li>• Flyway Schema Versioning</li>
                      <li>• Immutable Audit Log Table</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Concurrency & Safety */}
              <div className="bg-red-50/60 border border-red-200 rounded-xl p-5">
                <h4 className="font-bold text-red-900 mb-2">Concurrency Control &amp; Over-Allocation Prevention</h4>
                <p className="text-xs text-red-800 leading-relaxed mb-3">
                  In blood banking, two simultaneous requests must never be allocated the exact same unit of blood. LifeFlow addresses this with:
                </p>
                <div className="bg-white p-3 rounded-lg border border-red-200 font-mono text-[11px] text-slate-800 space-y-1">
                  <div>@Transactional(isolation = Isolation.SERIALIZABLE)</div>
                  <div>@Lock(LockModeType.PESSIMISTIC_WRITE)</div>
                  <div>SELECT u FROM BloodUnit u WHERE u.id IN :ids</div>
                  <div className="text-slate-500">// Guarantees single-thread reservation lock in PostgreSQL</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'er_diagram' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">PostgreSQL Relational Schema (11 Core Entities)</h3>
                <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md font-mono">3NF Normalized</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Users & Profiles */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                  <div className="font-bold text-slate-900 border-b border-slate-200 pb-2 mb-2 flex items-center justify-between">
                    <span>users</span>
                    <span className="text-[10px] text-slate-500">Parent Entity</span>
                  </div>
                  <div className="space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div>email: VARCHAR(120) [UNIQUE]</div>
                    <div>password_hash: VARCHAR(255)</div>
                    <div>full_name: VARCHAR(100)</div>
                    <div>role: ENUM (ADMIN, DONOR, ...)</div>
                    <div>is_active: BOOLEAN</div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 font-bold text-slate-900 flex items-center justify-between">
                    <span>donor_profiles</span>
                    <span className="text-[10px] text-blue-600 font-normal">1 : 1 with users</span>
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div><span className="text-blue-700 font-bold">FK</span> user_id -&gt; users(id)</div>
                    <div>blood_group: VARCHAR(10)</div>
                    <div>date_of_birth: DATE</div>
                    <div>last_donation_date: DATE</div>
                  </div>
                </div>

                {/* Facilities & Inventory */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                  <div className="font-bold text-slate-900 border-b border-slate-200 pb-2 mb-2 flex items-center justify-between">
                    <span>blood_banks &amp; hospitals</span>
                    <span className="text-[10px] text-slate-500">Facilities</span>
                  </div>
                  <div className="space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div>name, registration_no [UNIQUE]</div>
                    <div>city, state, pincode, is_approved</div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 font-bold text-slate-900 flex items-center justify-between">
                    <span>blood_units</span>
                    <span className="text-[10px] text-emerald-600 font-normal">Core Stock</span>
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div>unit_barcode: VARCHAR(50) [UNIQUE]</div>
                    <div><span className="text-blue-700 font-bold">FK</span> blood_bank_id -&gt; blood_banks</div>
                    <div>blood_group, component_type</div>
                    <div>collection_date, expiry_date</div>
                    <div>status: AVAILABLE | RESERVED | ISSUED | EXPIRED</div>
                    <div>hiv_tested, hbv_tested, malaria_tested</div>
                  </div>
                </div>

                {/* Requests, Reservations & Audit */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                  <div className="font-bold text-slate-900 border-b border-slate-200 pb-2 mb-2 flex items-center justify-between">
                    <span>blood_requests</span>
                    <span className="text-[10px] text-slate-500">Requisitions</span>
                  </div>
                  <div className="space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div>request_number: VARCHAR(40) [UNIQUE]</div>
                    <div><span className="text-blue-700 font-bold">FK</span> requester_id, hospital_id</div>
                    <div>units_requested, units_issued</div>
                    <div>urgency: ROUTINE | URGENT | CRITICAL</div>
                    <div>status: PENDING ... FULFILLED</div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 font-bold text-slate-900 flex items-center justify-between">
                    <span>inventory_transactions</span>
                    <span className="text-[10px] text-purple-600 font-normal">Immutable Audit</span>
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-700">
                    <div><span className="text-red-700 font-bold">PK</span> id: BIGSERIAL</div>
                    <div><span className="text-blue-700 font-bold">FK</span> blood_unit_id, blood_bank_id</div>
                    <div>transaction_type (INWARD, ISSUED, ...)</div>
                    <div>previous_status -&gt; new_status</div>
                    <div>performed_by, timestamp</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'apis' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Documented REST API Endpoints (Swagger / OpenAPI 3.0)</h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                {[
                  { method: 'POST', path: '/api/auth/login', desc: 'Authenticate user & issue signed JWT Bearer token', role: 'PUBLIC' },
                  { method: 'POST', path: '/api/auth/register', desc: 'Self-register Donor or Requester account', role: 'PUBLIC' },
                  { method: 'GET', path: '/api/inventory/availability', desc: 'Real-time stock search filtered by ABO/Rh group, component & city', role: 'PUBLIC' },
                  { method: 'POST', path: '/api/inventory/units', desc: 'Inward recording of verified, screened blood unit', role: 'BLOOD_BANK_STAFF, ADMIN' },
                  { method: 'POST', path: '/api/requests', desc: 'Submit patient requisition with urgency classification', role: 'REQUESTER, HOSPITAL_STAFF' },
                  { method: 'POST', path: '/api/requests/{id}/reservations', desc: 'Atomic stock reservation with concurrency lock', role: 'BLOOD_BANK_STAFF, ADMIN' },
                  { method: 'POST', path: '/api/requests/{id}/issue', desc: 'Formally issue units & update status to FULFILLED', role: 'BLOOD_BANK_STAFF, ADMIN' },
                  { method: 'POST', path: '/api/donations', desc: 'Book scheduled blood donation appointment', role: 'DONOR' },
                  { method: 'GET', path: '/api/admin/dashboard', desc: 'Aggregated analytics from PostgreSQL database', role: 'ADMIN' },
                  { method: 'GET', path: '/api/admin/audit-logs', desc: 'Query immutable security and inventory audit records', role: 'ADMIN' },
                ].map((ep, idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between hover:bg-slate-50">
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                          ep.method === 'GET'
                            ? 'bg-blue-100 text-blue-800'
                            : ep.method === 'POST'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="font-mono font-semibold text-slate-800">{ep.path}</span>
                      <span className="text-slate-500 hidden md:inline">— {ep.desc}</span>
                    </div>
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-1 rounded font-mono shrink-0">
                      {ep.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'migrations' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Flyway Database Migration Scripts</h3>
              <p className="text-xs text-slate-600">
                Located in <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">backend/src/main/resources/db/migration/</code> for automated schema provisioning.
              </p>
              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-[11px] overflow-x-auto max-h-72">
                <pre>{`-- Flyway V1__init_schema.sql (11 3NF Normalized Tables)
CREATE TABLE users (...);
CREATE TABLE donor_profiles (...);
CREATE TABLE blood_banks (...);
CREATE TABLE hospitals (...);
CREATE TABLE blood_units (...);
CREATE TABLE blood_requests (...);
CREATE TABLE blood_reservations (...);
CREATE TABLE inventory_transactions (...);
CREATE TABLE notifications (...);
CREATE TABLE audit_logs (...);

-- Flyway V2__seed_synthetic_data.sql (Demo Accounts & Stock)
INSERT INTO users (...) VALUES (1, 'admin@lifeflow.org', ...);
INSERT INTO blood_units (...) VALUES (1, 'BU-2026-O-NEG-001', ...);

-- Flyway V3__sync_sequences_and_fix_seed_consistency.sql
-- Synchronizes BIGSERIAL primary key sequences after explicit seed inserts
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users;
SELECT setval(pg_get_serial_sequence('blood_units', 'id'), COALESCE(MAX(id), 1)) FROM blood_units;
SELECT setval(pg_get_serial_sequence('blood_requests', 'id'), COALESCE(MAX(id), 1)) FROM blood_requests;
SELECT setval(pg_get_serial_sequence('blood_reservations', 'id'), COALESCE(MAX(id), 1)) FROM blood_reservations;`}</pre>
              </div>
            </div>
          )}

          {activeTab === 'run_guide' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">Local Execution &amp; Compilation Instructions</h3>
              <div className="space-y-3 text-xs">
                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-2">
                  <span className="font-bold text-slate-900 block">1. Run Full-Stack Integrated Portal (Current Setup)</span>
                  <div className="bg-slate-900 text-slate-100 p-2.5 rounded-lg font-mono">
                    npm run dev
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Runs the Express REST server on port 3000 with Vite middleware. Pre-seeded with 100% working demo data and real database transaction simulations.
                  </p>
                </div>

                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-2">
                  <span className="font-bold text-slate-900 block">2. Run Java Spring Boot Backend Locally with PostgreSQL</span>
                  <div className="bg-slate-900 text-slate-100 p-2.5 rounded-lg font-mono">
                    cd backend<br />
                    mvn clean install<br />
                    mvn spring-boot:run
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Requires Java 17+ and PostgreSQL on port 5432. Automatically runs Flyway migrations V1 and V2 on boot.
                  </p>
                </div>

                <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-2">
                  <span className="font-bold text-slate-900 block">3. Run JUnit 5 Automated Test Suite</span>
                  <div className="bg-slate-900 text-slate-100 p-2.5 rounded-lg font-mono">
                    mvn test
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    Executes unit tests verifying atomic reservation, expiry enforcement, and inventory audit tracking.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>LifeFlow Engineering Portal • Academic Demonstration</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
