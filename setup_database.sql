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
  admin_id INT NOT NULL,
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

-- Insert sample data
INSERT INTO superadmins (username, name, email, password, phone) VALUES 
('boss', 'Boss Admin', 'boss@aquarrance.com', 'password123', '1234567890')
ON DUPLICATE KEY UPDATE name='Boss Admin';

INSERT INTO admins (username, name, email, password, phone, created_by_superadmin) VALUES 
('john', 'John Employee', 'john@aquarrance.com', 'password123', '0987654321', 1),
('sarah', 'Sarah Employee', 'sarah@aquarrance.com', 'password123', '1122334455', 1)
ON DUPLICATE KEY UPDATE name=name;

INSERT INTO aquariums (name, description, location, capacity, created_by_superadmin) VALUES 
('Aquarium 1', 'Main aquarium', 'Front Office', 50, 1),
('Aquarium 2', 'Research tank', 'Lab', 30, 1),
('Aquarium 3', 'Display tank', 'Reception', 75, 1)
ON DUPLICATE KEY UPDATE name=name;

-- Assign employees to aquariums
INSERT IGNORE INTO admin_aquariums (admin_id, aquarium_id, assigned_by) VALUES 
(1, 1, 1),
(1, 2, 1),
(2, 2, 1),
(2, 3, 1);

-- Create sample tasks
INSERT INTO admin_tasks (admin_id, aquarium_id, title, description, priority, due_date, frequency, created_by) VALUES 
(1, 1, 'Check water parameters - Aquarium 1', 'Test pH, TDS, Ammonia levels', 'high', '2025-12-28', 'daily', 1),
(1, 2, 'Clean filter - Aquarium 2', 'Empty and replace filter media', 'medium', '2025-12-28', 'weekly', 1),
(1, 1, 'Feed fish - All Aquariums', 'Feed all aquariums', 'high', '2025-12-28', 'daily', 1)
ON DUPLICATE KEY UPDATE title=title;

-- Create sample reports
INSERT INTO admin_reports (admin_id, aquarium_id, note, status) VALUES 
(1, 1, 'All parameters normal, fish healthy', 'submitted'),
(1, 2, 'Slight ammonia increase, performed water change', 'submitted')
ON DUPLICATE KEY UPDATE note=note;
-- Sample Audit Trail Data for January 21, 2026
INSERT INTO audit_trail (superadmin_id, action, details, created_at) VALUES 
(1, 'LOGIN', JSON_OBJECT('user', 'Boss Admin', 'email', 'boss@aquarrance.com'), '2026-01-21 09:15:00'),
(1, 'CREATE_AQUARIUM', JSON_OBJECT('name', 'Aquarium 1', 'location', 'Front Office'), '2026-01-21 09:30:00'),
(1, 'VIEW_ADMINS', JSON_OBJECT('count', 2), '2026-01-21 10:00:00'),
(1, 'PROFILE_UPDATE', JSON_OBJECT('field', 'phone', 'new_value', '1234567890'), '2026-01-21 10:45:00'),
(1, 'PASSWORD_CHANGE', JSON_OBJECT('user', 'Boss Admin'), '2026-01-21 11:20:00')
ON DUPLICATE KEY UPDATE action=action;

-- Sample Audit Trail Data for Admins
INSERT INTO admin_audit_trail (admin_id, action, details, created_at) VALUES 
(1, 'LOGIN', JSON_OBJECT('email', 'john@aquarrance.com'), '2026-01-21 08:00:00'),
(1, 'PROFILE_UPDATE', JSON_OBJECT('field', 'email'), '2026-01-21 08:30:00'),
(1, 'PASSWORD_CHANGE', JSON_OBJECT('user', 'John Employee'), '2026-01-21 09:00:00'),
(2, 'LOGIN', JSON_OBJECT('email', 'sarah@aquarrance.com'), '2026-01-21 08:15:00'),
(2, 'VIEW_AUDIT_TRAIL', JSON_OBJECT('records', 10), '2026-01-21 09:45:00')
ON DUPLICATE KEY UPDATE action=action;