-- ==============================================================================
-- Flyway Database Migration: V2__seed_synthetic_data.sql
-- Online Blood Bank Management Portal - Synthetic Demonstration & Test Data
-- NOTICE: ALL DATA IN THIS FILE IS PURELY SYNTHETIC AND FOR ACADEMIC TESTING.
-- ==============================================================================

-- 1. USERS (BCrypt hash for 'Password@123': $2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6)
INSERT INTO users (id, email, password_hash, full_name, phone_number, role, is_active, created_at, updated_at) VALUES
(1, 'admin@lifeflow.org', '$2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6', 'Dr. Sarah Mitchell (Administrator)', '+1-800-555-0199', 'ADMIN', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'staff.redcross@lifeflow.org', '$2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6', 'Elena Rostova (Lab Technologist)', '+1-555-014-8822', 'BLOOD_BANK_STAFF', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 'hospital.stjude@lifeflow.org', '$2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6', 'Dr. Marcus Vance (Emergency Desk)', '+1-555-019-3341', 'HOSPITAL_STAFF', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 'donor.alex@example.org', '$2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6', 'Alexander Chen (Regular Donor)', '+1-555-012-7711', 'DONOR', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, 'requester.david@example.org', '$2a$10$cplrWsRtmPNBanN3pEFwuOvJSnPmwA.Hf6S2of0SLdv5oVSlFK6h6', 'David Miller (Family Requester)', '+1-555-017-9933', 'REQUESTER', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 2. BLOOD BANKS
INSERT INTO blood_banks (id, name, registration_number, email, phone, address, city, state, pincode, is_approved, operating_hours) VALUES
(1, 'Central Metro Blood Bank & Transfusion Center', 'BB-METRO-2024-001', 'central.metro@lifeflow.org', '+1-555-223-4411', '742 Healthcare Boulevard', 'Metro City', 'CA', '94103', true, '24/7 Transfusion Care'),
(2, 'Red Cross Regional Blood Transfusion Hub', 'BB-RC-2023-088', 'redcross.regional@lifeflow.org', '+1-555-442-8899', '120 Hope Avenue, Suite 4B', 'Metro City', 'CA', '94107', true, 'Mon-Sat 08:00 - 20:00'),
(3, 'Northside Community Blood Repository', 'BB-NCBR-2024-102', 'northside@lifeflow.org', '+1-555-771-3322', '89 Valley Road', 'Oakland', 'CA', '94601', true, '24/7 Emergency Wing');

-- 3. HOSPITALS
INSERT INTO hospitals (id, name, license_number, contact_person, email, phone, address, city, state, pincode, is_approved) VALUES
(1, 'St. Jude Memorial Hospital & Trauma Center', 'HOSP-SJM-9921', 'Dr. Marcus Vance', 'trauma@stjude-health.org', '+1-555-300-1100', '500 St. Jude Parkway', 'Metro City', 'CA', '94103', true),
(2, 'Bayview University Medical Center', 'HOSP-BUMC-8812', 'Nurse Supervisor Janet Grey', 'bloodbank.liaison@bayview.edu', '+1-555-400-2200', '100 Medical Center Drive', 'Metro City', 'CA', '94110', true),
(3, 'Highland General Childrens Hospital', 'HOSP-HGCH-7744', 'Dr. Thomas Wayne', 'pediatrics.transfusion@highland.org', '+1-555-500-3300', '250 Pediatric Way', 'Oakland', 'CA', '94602', true);

-- 4. DONOR PROFILE
INSERT INTO donor_profiles (id, user_id, blood_group, date_of_birth, gender, address, city, state, pincode, last_donation_date, is_available, medical_declaration) VALUES
(1, 4, 'O-', '1995-04-12', 'MALE', '34 Pine Needle Lane', 'Metro City', 'CA', '94103', '2026-07-15', true, 'No chronic illnesses, verified negative for infectious markers.');

-- 5. DONATIONS
INSERT INTO donations (id, donor_id, blood_bank_id, appointment_date, appointment_time, status, units_donated, hemoglobin_level, blood_pressure, screening_notes) VALUES
(1, 1, 1, '2026-07-15', '10:30 AM – 11:30 AM', 'COMPLETED', 1, 14.8, '118/76', 'Excellent vitals, donation completed without adverse reactions.'),
(2, 1, 1, '2026-11-05', '09:00 AM – 10:00 AM', 'SCHEDULED', 0, NULL, NULL, 'Routine voluntary apheresis appointment.');

-- 6. BLOOD UNITS INVENTORY (Verified, tested, and stored)
INSERT INTO blood_units (id, unit_barcode, blood_bank_id, donation_id, blood_group, component_type, volume_ml, collection_date, expiry_date, status, hiv_tested, hbv_tested, hcv_tested, syphilis_tested, malaria_tested, storage_location) VALUES
(1, 'BU-2026-O-NEG-001', 1, 1, 'O-', 'PACKED_RBC', 450, '2026-10-10', '2026-11-21', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault A-12'),
(2, 'BU-2026-O-NEG-002', 1, NULL, 'O-', 'WHOLE_BLOOD', 450, '2026-10-15', '2026-11-19', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault A-13'),
(3, 'BU-2026-A-POS-003', 1, NULL, 'A+', 'PACKED_RBC', 450, '2026-10-05', '2026-11-16', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault B-04'),
(4, 'BU-2026-A-POS-004', 1, NULL, 'A+', 'PLATELETS', 300, '2026-10-26', '2026-10-31', 'AVAILABLE', true, true, true, true, true, 'Platelet Agitator 2'),
(5, 'BU-2026-B-POS-005', 1, NULL, 'B+', 'FRESH_FROZEN_PLASMA', 250, '2026-09-01', '2027-08-31', 'AVAILABLE', true, true, true, true, true, 'Deep Freezer D-01 (-30C)'),
(6, 'BU-2026-AB-POS-006', 2, NULL, 'AB+', 'WHOLE_BLOOD', 450, '2026-10-18', '2026-11-22', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault C-01'),
(7, 'BU-2026-O-POS-007', 2, NULL, 'O+', 'PACKED_RBC', 450, '2026-10-12', '2026-11-23', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault C-02'),
(8, 'BU-2026-O-POS-008', 2, NULL, 'O+', 'PLATELETS', 300, '2026-10-27', '2026-11-01', 'AVAILABLE', true, true, true, true, true, 'Platelet Agitator 1'),
(9, 'BU-2026-B-NEG-009', 3, NULL, 'B-', 'PACKED_RBC', 450, '2026-10-08', '2026-11-19', 'AVAILABLE', true, true, true, true, true, 'Cold Storage Vault N-08'),
(10, 'BU-2026-A-NEG-010', 3, NULL, 'A-', 'CRYOPRECIPITATE', 150, '2026-08-15', '2027-08-15', 'AVAILABLE', true, true, true, true, true, 'Deep Freezer D-02 (-30C)');

-- 7. BLOOD REQUESTS
INSERT INTO blood_requests (id, request_number, requester_id, hospital_id, blood_bank_id, patient_name, patient_mrn, blood_group, component_type, units_requested, units_allocated, units_issued, urgency_level, status, reason, doctor_name, prescription_notes) VALUES
(1, 'REQ-2026-10291', 5, 1, 1, 'Robert Miller', 'MRN-78229', 'O-', 'PACKED_RBC', 2, 0, 0, 'CRITICAL_EMERGENCY', 'APPROVED', 'Emergency aortic repair surgical protocol. Immediate cross-match matching requested.', 'Dr. Vance', 'Verified blood typing test attached. Priority 1 triage.'),
(2, 'REQ-2026-10292', 3, 2, 2, 'Emily Stone', 'MRN-99120', 'A+', 'PLATELETS', 1, 1, 1, 'URGENT', 'FULFILLED', 'Acute thrombocytopenia secondary to chemotherapy.', 'Dr. Janet Grey', 'Completed infusion.');

-- 8. NOTIFICATIONS
INSERT INTO notifications (id, user_id, title, message, type, is_read, reference_url) VALUES
(1, 5, 'Blood Request Approved', 'Your urgent blood request REQ-2026-10291 has been reviewed and approved by Central Metro Blood Bank.', 'REQUEST_UPDATE', false, '/requests/1'),
(2, 4, 'Upcoming Donation Appointment', 'Reminder: You have a scheduled donation at Central Metro Blood Bank on Nov 05, 2026 at 09:00 AM.', 'APPOINTMENT', false, '/donor/appointments'),
(3, 2, 'Low Stock Alert: O- Negative', 'O- Negative inventory currently below minimum safety threshold (2 units available).', 'INVENTORY_ALERT', false, '/staff/inventory');

-- 9. AUDIT LOGS
INSERT INTO audit_logs (id, user_id, user_email, role, action, entity_name, entity_id, client_ip, details) VALUES
(1, 1, 'admin@lifeflow.org', 'ADMIN', 'SYSTEM_BOOTSTRAP', 'SYSTEM', 'ROOT', '127.0.0.1', 'Bootstrap initialization of blood banks and synthetic seed data.'),
(2, 2, 'staff.redcross@lifeflow.org', 'BLOOD_BANK_STAFF', 'INVENTORY_INWARD', 'BloodUnit', 'BU-2026-O-NEG-001', '192.168.1.105', 'Screened safe for transfusion (HIV, HBV, HCV, Syphilis, Malaria negative).');
