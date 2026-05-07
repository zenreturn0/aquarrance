-- Aquarrance Database Schema (PostgreSQL)

-- Create ENUM types
CREATE TYPE priority_enum AS ENUM ('low', 'medium', 'high');
CREATE TYPE status_enum AS ENUM ('pending', 'completed');
CREATE TYPE report_status_enum AS ENUM ('draft', 'submitted', 'reviewed');

-- Superadmins (System Administrators)
CREATE TABLE IF NOT EXISTS superadmins (
  superadmin_id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  iot_pin VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Admins (Employees)
CREATE TABLE IF NOT EXISTS admins (
  admin_id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  iot_pin VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  created_by_superadmin INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id)
);

-- Aquariums
CREATE TABLE IF NOT EXISTS aquariums (
  aquarium_id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  capacity INT,
  water_type VARCHAR(50) DEFAULT 'Fresh Water',
  fish_type VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_by_superadmin INT,
  created_by_admin INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id),
  FOREIGN KEY (created_by_admin) REFERENCES admins(admin_id)
);

-- Admin Assignments to Aquariums
CREATE TABLE IF NOT EXISTS admin_aquariums (
  assignment_id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL,
  aquarium_id INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_by INT,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES superadmins(superadmin_id),
  UNIQUE (admin_id, aquarium_id)
);

-- Tasks for Admins
CREATE TABLE IF NOT EXISTS admin_tasks (
  task_id SERIAL PRIMARY KEY,
  admin_id INT,
  aquarium_id INT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  priority priority_enum DEFAULT 'medium',
  status status_enum DEFAULT 'pending',
  due_date DATE,
  frequency VARCHAR(50),
  created_by INT,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES superadmins(superadmin_id)
);

-- Daily Reports from Admins
CREATE TABLE IF NOT EXISTS admin_reports (
  report_id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL,
  aquarium_id INT NOT NULL,
  note TEXT NOT NULL,
  status report_status_enum DEFAULT 'submitted',
  reviewed_by INT,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES superadmins(superadmin_id)
);

-- Audit Trail for Superadmins
CREATE TABLE IF NOT EXISTS audit_trail (
  audit_id SERIAL PRIMARY KEY,
  superadmin_id INT NOT NULL,
  action VARCHAR(100),
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id)
);

-- Audit Trail for Admins
CREATE TABLE IF NOT EXISTS admin_audit_trail (
  audit_id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL,
  action VARCHAR(100),
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
);

-- Company Settings (Branding)
CREATE TABLE IF NOT EXISTS company_settings (
  setting_id SERIAL PRIMARY KEY,
  superadmin_id INT NOT NULL UNIQUE,
  company_name VARCHAR(255),
  company_logo VARCHAR(500),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id) ON DELETE CASCADE
);

-- IoT Devices
CREATE TABLE IF NOT EXISTS iot_devices (
  iot_device_id SERIAL PRIMARY KEY,
  account_id VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  device_name VARCHAR(255),
  aquarium_id INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_by_superadmin INT,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_iot_account_id ON iot_devices(account_id);
CREATE INDEX IF NOT EXISTS idx_iot_aquarium_id ON iot_devices(aquarium_id);

-- Insert demo data
INSERT INTO superadmins (username, name, email, password, phone) 
VALUES ('admin', 'System Admin', 'admin@aquarrance.com', 'password', '555-0000')
ON CONFLICT (username) DO NOTHING;

INSERT INTO admins (username, name, email, password, phone, created_by_superadmin) 
VALUES ('demo', 'Demo User', 'demo@aquarrance.com', 'password', '555-0001', 1)
ON CONFLICT (username) DO NOTHING;
