-- ==============================================================================
-- Flyway Database Migration: V1__init_schema.sql
-- Online Blood Bank Management Portal - PostgreSQL Relational Database Schema
-- Normalized relational model conforming to Codd's 3NF, strict constraints & indexes
-- ==============================================================================

-- 1. USERS & ROLES
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('ADMIN', 'DONOR', 'REQUESTER', 'HOSPITAL_STAFF', 'BLOOD_BANK_STAFF')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- 2. BLOOD BANKS
CREATE TABLE blood_banks (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(60) NOT NULL,
    state VARCHAR(60) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    operating_hours VARCHAR(100) DEFAULT '24/7 Service',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_blood_banks_city ON blood_banks(city);
CREATE INDEX idx_blood_banks_approved ON blood_banks(is_approved);

-- 3. HOSPITALS
CREATE TABLE hospitals (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    contact_person VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(60) NOT NULL,
    state VARCHAR(60) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_hospitals_city ON hospitals(city);
CREATE INDEX idx_hospitals_approved ON hospitals(is_approved);

-- 4. DONOR PROFILES
CREATE TABLE donor_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    blood_group VARCHAR(10) NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    address TEXT NOT NULL,
    city VARCHAR(60) NOT NULL,
    state VARCHAR(60) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    last_donation_date DATE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    medical_declaration TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_donor_profiles_blood_group ON donor_profiles(blood_group);
CREATE INDEX idx_donor_profiles_city ON donor_profiles(city);
CREATE INDEX idx_donor_profiles_available ON donor_profiles(is_available);

-- 5. DONATIONS
CREATE TABLE donations (
    id BIGSERIAL PRIMARY KEY,
    donor_id BIGINT NOT NULL REFERENCES donor_profiles(id) ON DELETE RESTRICT,
    blood_bank_id BIGINT NOT NULL REFERENCES blood_banks(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    appointment_time VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'DEFERRED')),
    units_donated INT DEFAULT 0,
    hemoglobin_level NUMERIC(4,1),
    blood_pressure VARCHAR(20),
    screening_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_donations_donor ON donations(donor_id);
CREATE INDEX idx_donations_bank ON donations(blood_bank_id);
CREATE INDEX idx_donations_status ON donations(status);

-- 6. BLOOD UNITS (INVENTORY)
CREATE TABLE blood_units (
    id BIGSERIAL PRIMARY KEY,
    unit_barcode VARCHAR(50) NOT NULL UNIQUE,
    blood_bank_id BIGINT NOT NULL REFERENCES blood_banks(id) ON DELETE RESTRICT,
    donation_id BIGINT REFERENCES donations(id) ON DELETE SET NULL,
    blood_group VARCHAR(10) NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    component_type VARCHAR(30) NOT NULL CHECK (component_type IN ('WHOLE_BLOOD', 'PACKED_RBC', 'PLATELETS', 'FRESH_FROZEN_PLASMA', 'CRYOPRECIPITATE')),
    volume_ml INT NOT NULL DEFAULT 450,
    collection_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('AVAILABLE', 'RESERVED', 'ISSUED', 'EXPIRED', 'QUARANTINED', 'DISCARDED')),
    hiv_tested BOOLEAN NOT NULL DEFAULT TRUE,
    hbv_tested BOOLEAN NOT NULL DEFAULT TRUE,
    hcv_tested BOOLEAN NOT NULL DEFAULT TRUE,
    syphilis_tested BOOLEAN NOT NULL DEFAULT TRUE,
    malaria_tested BOOLEAN NOT NULL DEFAULT TRUE,
    storage_location VARCHAR(50) DEFAULT 'Cold Room Section A',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_blood_units_status ON blood_units(status);
CREATE INDEX idx_blood_units_bg_comp ON blood_units(blood_group, component_type, status);
CREATE INDEX idx_blood_units_expiry ON blood_units(expiry_date);
CREATE INDEX idx_blood_units_bank ON blood_units(blood_bank_id);

-- 7. BLOOD REQUESTS
CREATE TABLE blood_requests (
    id BIGSERIAL PRIMARY KEY,
    request_number VARCHAR(40) NOT NULL UNIQUE,
    requester_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    hospital_id BIGINT REFERENCES hospitals(id) ON DELETE RESTRICT,
    blood_bank_id BIGINT REFERENCES blood_banks(id) ON DELETE RESTRICT,
    patient_name VARCHAR(100) NOT NULL,
    patient_mrn VARCHAR(50),
    blood_group VARCHAR(10) NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    component_type VARCHAR(30) NOT NULL CHECK (component_type IN ('WHOLE_BLOOD', 'PACKED_RBC', 'PLATELETS', 'FRESH_FROZEN_PLASMA', 'CRYOPRECIPITATE')),
    units_requested INT NOT NULL CHECK (units_requested > 0),
    units_allocated INT NOT NULL DEFAULT 0,
    units_issued INT NOT NULL DEFAULT 0,
    urgency_level VARCHAR(30) NOT NULL CHECK (urgency_level IN ('ROUTINE', 'URGENT', 'CRITICAL_EMERGENCY')),
    status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'REJECTED', 'CANCELLED')),
    reason TEXT NOT NULL,
    doctor_name VARCHAR(100),
    prescription_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_blood_requests_status ON blood_requests(status);
CREATE INDEX idx_blood_requests_requester ON blood_requests(requester_id);
CREATE INDEX idx_blood_requests_urgency ON blood_requests(urgency_level);

-- 8. BLOOD RESERVATIONS (ATOMIC LOCK LINK)
CREATE TABLE blood_reservations (
    id BIGSERIAL PRIMARY KEY,
    blood_request_id BIGINT NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
    blood_unit_id BIGINT NOT NULL REFERENCES blood_units(id) ON DELETE RESTRICT,
    reserved_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('ACTIVE', 'FULFILLED', 'RELEASED_EXPIRED', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reservations_req ON blood_reservations(blood_request_id);
CREATE INDEX idx_reservations_unit ON blood_reservations(blood_unit_id);
CREATE INDEX idx_reservations_status ON blood_reservations(status);

-- 9. INVENTORY TRANSACTIONS (IMMUTABLE AUDIT TRAIL)
CREATE TABLE inventory_transactions (
    id BIGSERIAL PRIMARY KEY,
    blood_unit_id BIGINT NOT NULL REFERENCES blood_units(id) ON DELETE RESTRICT,
    blood_bank_id BIGINT NOT NULL REFERENCES blood_banks(id) ON DELETE RESTRICT,
    transaction_type VARCHAR(30) NOT NULL CHECK (transaction_type IN ('INWARD_DONATION', 'RESERVED', 'UNRESERVED', 'ISSUED', 'EXPIRED_MARKED', 'DISCARDED')),
    quantity INT NOT NULL DEFAULT 1,
    previous_status VARCHAR(30) NOT NULL,
    new_status VARCHAR(30) NOT NULL,
    reference_type VARCHAR(50),
    reference_id VARCHAR(50),
    remarks TEXT,
    performed_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inventory_tx_bank ON inventory_transactions(blood_bank_id);
CREATE INDEX idx_inventory_tx_unit ON inventory_transactions(blood_unit_id);
CREATE INDEX idx_inventory_tx_type ON inventory_transactions(transaction_type);

-- 10. NOTIFICATIONS
CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('REQUEST_UPDATE', 'APPOINTMENT', 'INVENTORY_ALERT', 'SYSTEM', 'APPROVAL')),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    reference_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);

-- 11. AUDIT LOGS (SECURITY & COMPLIANCE)
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    user_email VARCHAR(120),
    role VARCHAR(30),
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(60) NOT NULL,
    entity_id VARCHAR(60),
    client_ip VARCHAR(50),
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_name, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
