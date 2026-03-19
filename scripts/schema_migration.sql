-- Vidya Printers ERP - Schema Migration
-- Run this in Supabase SQL Editor to add missing columns

-- 1. Add missing columns to profiles table
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS designation TEXT,
  ADD COLUMN IF NOT EXISTS emp_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Active';

-- 2. Fix clients_data - add missing columns
ALTER TABLE clients_data
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS billing_address TEXT,
  ADD COLUMN IF NOT EXISTS gst_number TEXT;

-- Note: clients_data uses profile_id as primary reference

-- 3. Ensure expenses table has all required columns
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS amount NUMERIC,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS logged_by TEXT;

-- 4. Ensure suppliers table has all required columns
ALTER TABLE suppliers
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ADD COLUMN IF NOT EXISTS vendor_name TEXT,
  ADD COLUMN IF NOT EXISTS contact_number TEXT,
  ADD COLUMN IF NOT EXISTS materials_supplied TEXT,
  ADD COLUMN IF NOT EXISTS pending_payable NUMERIC DEFAULT 0;

-- Migration complete!
SELECT 'Migration applied successfully' as status;
