-- Migration: Add is_active column to admins table
-- This script adds the is_active column if it doesn't exist

ALTER TABLE admins ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Update any existing records to ensure they have the column set
UPDATE admins SET is_active = TRUE WHERE is_active IS NULL;
