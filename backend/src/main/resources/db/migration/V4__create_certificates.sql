-- ==============================================================================
-- Flyway Database Migration: V4__create_certificates.sql
-- Online Blood Bank Management Portal - Digital Donation Certificates
-- ==============================================================================

-- 1. CERTIFICATES TABLE
CREATE TABLE certificates (
    id BIGSERIAL PRIMARY KEY,
    certificate_number VARCHAR(60) NOT NULL UNIQUE,
    donation_id BIGINT NOT NULL UNIQUE REFERENCES donations(id) ON DELETE RESTRICT,
    donor_id BIGINT NOT NULL REFERENCES donor_profiles(id) ON DELETE RESTRICT,
    blood_bank_id BIGINT NOT NULL REFERENCES blood_banks(id) ON DELETE RESTRICT,
    verified_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    verification_code VARCHAR(60) NOT NULL UNIQUE,
    certificate_url VARCHAR(255),
    notes VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_certificates_donor ON certificates(donor_id);
CREATE INDEX idx_certificates_donation ON certificates(donation_id);
CREATE INDEX idx_certificates_number ON certificates(certificate_number);
CREATE INDEX idx_certificates_code ON certificates(verification_code);

-- 2. SEED CERTIFICATE FOR HISTORICAL COMPLETED DONATION #1
-- Donation 1 is completed by donor 1 (Alexander Chen, user ID 4) at blood bank 1 on 2026-07-15
INSERT INTO certificates (
    id, certificate_number, donation_id, donor_id, blood_bank_id, 
    verified_by_user_id, issue_date, verification_code, notes, created_at, updated_at
) VALUES (
    1,
    'CERT-2026-LF-001092',
    1,
    1,
    1,
    2,
    '2026-07-15',
    'VRF-LF-2026-78401A',
    'Voluntary whole blood donation verified by clinical laboratory team',
    '2026-07-15 11:30:00+00',
    '2026-07-15 11:30:00+00'
) ON CONFLICT (certificate_number) DO NOTHING;

-- 3. SYNCHRONIZE SEQUENCE
SELECT setval(pg_get_serial_sequence('certificates', 'id'), COALESCE(MAX(id), 1)) FROM certificates;

