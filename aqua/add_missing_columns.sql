-- Add missing columns to aquariums table
ALTER TABLE aquariums ADD COLUMN water_type VARCHAR(50) DEFAULT 'Fresh Water';
ALTER TABLE aquariums ADD COLUMN fish_type VARCHAR(100);
ALTER TABLE aquariums ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
