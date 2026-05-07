-- Add iot_pin column to superadmins table
ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20);

-- Add iot_pin column to admins table  
ALTER TABLE admins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20);

-- Verify columns were added
DESCRIBE superadmins;
DESCRIBE admins;
