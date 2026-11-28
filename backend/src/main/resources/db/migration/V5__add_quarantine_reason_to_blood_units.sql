-- ==============================================================================
-- Flyway Database Migration: V5__add_quarantine_reason_to_blood_units.sql
-- Online Blood Bank Management Portal - Traceable Quarantine Reasons
-- ==============================================================================

ALTER TABLE blood_units ADD COLUMN IF NOT EXISTS quarantine_reason VARCHAR(255);

