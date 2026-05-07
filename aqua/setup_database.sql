-- Run this in MySQL to set up the Aquarrance database

-- Create database
CREATE DATABASE IF NOT EXISTS aquarrance_db;
USE aquarrance_db;

-- Superadmins (System Administrators)
CREATE TABLE IF NOT EXISTS superadmins (
  superadmin_id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  iot_pin VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Admins (Employees)
CREATE TABLE IF NOT EXISTS admins (
  admin_id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  iot_pin VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  created_by_superadmin INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id)
);

-- Aquariums
CREATE TABLE IF NOT EXISTS aquariums (
  aquarium_id INT PRIMARY KEY AUTO_INCREMENT,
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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id),
  FOREIGN KEY (created_by_admin) REFERENCES admins(admin_id)
);

-- Admin Assignments to Aquariums
CREATE TABLE IF NOT EXISTS admin_aquariums (
  assignment_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT NOT NULL,
  aquarium_id INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_by INT,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES superadmins(superadmin_id),
  UNIQUE KEY unique_admin_aquarium (admin_id, aquarium_id)
);

-- Tasks for Admins
CREATE TABLE IF NOT EXISTS admin_tasks (
  task_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT,
  aquarium_id INT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  status ENUM('pending', 'completed') DEFAULT 'pending',
  due_date DATE,
  frequency VARCHAR(50),
  created_by INT,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES superadmins(superadmin_id)
);

-- Daily Reports from Admins
CREATE TABLE IF NOT EXISTS admin_reports (
  report_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT NOT NULL,
  aquarium_id INT NOT NULL,
  note TEXT NOT NULL,
  status ENUM('draft', 'submitted', 'reviewed') DEFAULT 'submitted',
  reviewed_by INT,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES superadmins(superadmin_id)
);

-- Audit Trail for Superadmins
CREATE TABLE IF NOT EXISTS audit_trail (
  audit_id INT PRIMARY KEY AUTO_INCREMENT,
  superadmin_id INT NOT NULL,
  action VARCHAR(100),
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id)
);

-- Audit Trail for Admins
CREATE TABLE IF NOT EXISTS admin_audit_trail (
  audit_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT NOT NULL,
  action VARCHAR(100),
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
);

-- Sensor Readings from IoT Devices
CREATE TABLE IF NOT EXISTS sensor_readings (
  reading_id INT PRIMARY KEY AUTO_INCREMENT,
  aquarium_id INT NOT NULL,
  sensor VARCHAR(100) NOT NULL,
  value FLOAT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  INDEX idx_aquarium (aquarium_id),
  INDEX idx_created_at (created_at)
);

-- Company Settings (Branding)
CREATE TABLE IF NOT EXISTS company_settings (
  setting_id INT PRIMARY KEY AUTO_INCREMENT,
  superadmin_id INT NOT NULL UNIQUE,
  company_name VARCHAR(255),
  company_logo VARCHAR(500),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id) ON DELETE CASCADE
);

-- IoT Devices (for 4x4 keypad and sensor devices)
CREATE TABLE IF NOT EXISTS iot_devices (
  iot_device_id INT PRIMARY KEY AUTO_INCREMENT,
  account_id VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  device_name VARCHAR(255),
  aquarium_id INT,
  is_active BOOLEAN DEFAULT TRUE,
  created_by_superadmin INT,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id) ON DELETE CASCADE,
  INDEX idx_account_id (account_id),
  INDEX idx_aquarium_id (aquarium_id)
);

-- REMOVED: Test data has been removed to ensure new superadmin signups start with clean/empty accounts
-- When a new user signs up as a superadmin, they should see zero data (no aquariums, tasks, reports, etc.)
-- This ensures proper data isolation between users
-- 
-- If you need test data for development/testing, create a separate seed script:
-- - scripts/seed_test_data.sql (run manually when needed)
-- - Or add it back here only during development and remove before production