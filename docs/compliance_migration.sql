-- Compliance Migration: RERA & DPDP
-- Run this in your Supabase SQL Editor

-- 1. Add Agent status and RERA ID to properties
ALTER TABLE properties 
ADD COLUMN IF NOT EXISTS is_agent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS rera_registration_number TEXT;

-- 2. Add Terms Acceptance to profiles (for DPDP Consent)
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS accepted_terms BOOLEAN DEFAULT FALSE;

-- Optional: Add a comment ensuring reporting is considered
-- (Reporting will be handled via a separate table later if needed, 
-- or initially just via email trigger/flagging)
