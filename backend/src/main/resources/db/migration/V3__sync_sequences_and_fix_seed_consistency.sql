-- ==============================================================================
-- Flyway Database Migration: V3__sync_sequences_and_fix_seed_consistency.sql
-- Online Blood Bank Management Portal - Sequence Synchronization & Seed Integrity
-- ==============================================================================

-- 1. Synchronize PostgreSQL Primary Key Sequences (Fixes Duplicate-Key on BIGSERIAL inserts)
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users;
SELECT setval(pg_get_serial_sequence('blood_banks', 'id'), COALESCE(MAX(id), 1)) FROM blood_banks;
SELECT setval(pg_get_serial_sequence('hospitals', 'id'), COALESCE(MAX(id), 1)) FROM hospitals;
SELECT setval(pg_get_serial_sequence('donor_profiles', 'id'), COALESCE(MAX(id), 1)) FROM donor_profiles;
SELECT setval(pg_get_serial_sequence('donations', 'id'), COALESCE(MAX(id), 1)) FROM donations;
SELECT setval(pg_get_serial_sequence('blood_units', 'id'), COALESCE(MAX(id), 1)) FROM blood_units;
SELECT setval(pg_get_serial_sequence('blood_requests', 'id'), COALESCE(MAX(id), 1)) FROM blood_requests;
SELECT setval(pg_get_serial_sequence('blood_reservations', 'id'), COALESCE(MAX(id), 1)) FROM blood_reservations;
SELECT setval(pg_get_serial_sequence('inventory_transactions', 'id'), COALESCE(MAX(id), 1)) FROM inventory_transactions;
SELECT setval(pg_get_serial_sequence('notifications', 'id'), COALESCE(MAX(id), 1)) FROM notifications;
SELECT setval(pg_get_serial_sequence('audit_logs', 'id'), COALESCE(MAX(id), 1)) FROM audit_logs;

-- 2. Audit Trail & Relational Integrity for Fulfilled Seed Request REQ-2026-10292
-- Mark unit 4 as ISSUED to match REQ-2026-10292 fulfillment state
UPDATE blood_units 
SET status = 'ISSUED' 
WHERE id = 4 AND status = 'AVAILABLE';

-- Insert corresponding reservation record for audit completeness
INSERT INTO blood_reservations (blood_request_id, blood_unit_id, expires_at, status, created_at)
SELECT 2, 4, CURRENT_TIMESTAMP, 'FULFILLED', CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1 FROM blood_reservations WHERE blood_request_id = 2 AND blood_unit_id = 4
);

-- Insert inventory transaction record for issuance
INSERT INTO inventory_transactions (
    blood_unit_id, blood_bank_id, transaction_type, quantity, previous_status, 
    new_status, reference_type, reference_id, remarks, performed_by_user_id, created_at
)
SELECT 
    4, 1, 'ISSUED', 1, 'RESERVED', 
    'ISSUED', 'BLOOD_REQUEST', 'REQ-2026-10292', 
    'Formally issued and transfused for clinical oncology request REQ-2026-10292', 
    2, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1 FROM inventory_transactions WHERE reference_id = 'REQ-2026-10292' AND transaction_type = 'ISSUED'
);

-- Re-sync sequences after any inserts
SELECT setval(pg_get_serial_sequence('blood_reservations', 'id'), COALESCE(MAX(id), 1)) FROM blood_reservations;
SELECT setval(pg_get_serial_sequence('inventory_transactions', 'id'), COALESCE(MAX(id), 1)) FROM inventory_transactions;
