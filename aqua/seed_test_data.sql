-- OPTIONAL: Seed Test Data for Aquarrance
-- This file contains sample data for DEVELOPMENT/TESTING ONLY
-- DO NOT run this script in production environments
-- Only use when you need test data for manual testing or development

-- Create test superadmin accounts
INSERT INTO superadmins (username, name, email, password, phone, created_at) VALUES 
('boss', 'Boss Admin', 'boss@aquarrance.com', 'password123', '1234567890', NOW()),
('lucas', 'Lucas Admin', 'lucas@aquarrance.com', 'password123', '5555555555', NOW())
ON DUPLICATE KEY UPDATE name=name;

-- Create test staff accounts (admins/employees)
-- These are created BY the superadmin with ID 1
INSERT INTO admins (username, name, email, password, phone, is_active, created_by_superadmin, created_at) VALUES 
('john', 'John Employee', 'john@aquarrance.com', 'password123', '0987654321', TRUE, 1, NOW()),
('sarah', 'Sarah Employee', 'sarah@aquarrance.com', 'password123', '1122334455', TRUE, 1, NOW())
ON DUPLICATE KEY UPDATE name=name;

-- Create test aquariums (owned by superadmin 1)
INSERT INTO aquariums (name, description, location, capacity, created_by_superadmin, is_active, created_at) VALUES 
('Aquarium 1', 'Main aquarium', 'Front Office', 50, 1, TRUE, NOW()),
('Aquarium 2', 'Research tank', 'Lab', 30, 1, TRUE, NOW()),
('Aquarium 3', 'Display tank', 'Reception', 75, 1, TRUE, NOW())
ON DUPLICATE KEY UPDATE name=name;

-- Assign staff members to aquariums (superadmin 1 assigns them)
INSERT IGNORE INTO admin_aquariums (admin_id, aquarium_id, assigned_by, assigned_at) VALUES 
(1, 1, 1, NOW()),
(1, 2, 1, NOW()),
(2, 2, 1, NOW()),
(2, 3, 1, NOW());

-- Create test tasks
INSERT INTO admin_tasks (admin_id, aquarium_id, title, description, priority, due_date, frequency, created_by, created_at) VALUES 
(1, 1, 'Check water parameters - Aquarium 1', 'Test pH, TDS, Ammonia levels', 'high', CURDATE() + INTERVAL 7 DAY, 'daily', 1, NOW()),
(1, 2, 'Clean filter - Aquarium 2', 'Empty and replace filter media', 'medium', CURDATE() + INTERVAL 7 DAY, 'weekly', 1, NOW()),
(2, 3, 'Feed fish - Aquarium 3', 'Feed all fish in Aquarium 3', 'high', CURDATE() + INTERVAL 1 DAY, 'daily', 1, NOW())
ON DUPLICATE KEY UPDATE title=title;

-- Create test reports
INSERT INTO admin_reports (admin_id, aquarium_id, note, status, created_at) VALUES 
(1, 1, 'All parameters normal, fish healthy', 'submitted', NOW()),
(1, 2, 'Slight ammonia increase, performed water change', 'submitted', NOW())
ON DUPLICATE KEY UPDATE note=note;

-- Sample audit trail entries
INSERT INTO audit_trail (superadmin_id, action, details, created_at) VALUES 
(1, 'LOGIN', JSON_OBJECT('user', 'Boss Admin', 'email', 'boss@aquarrance.com'), NOW()),
(1, 'CREATE_AQUARIUM', JSON_OBJECT('name', 'Aquarium 1', 'location', 'Front Office'), NOW()),
(1, 'VIEW_ADMINS', JSON_OBJECT('count', 2), NOW())
ON DUPLICATE KEY UPDATE action=action;

-- Sample admin audit trail entries
INSERT INTO admin_audit_trail (admin_id, action, details, created_at) VALUES 
(1, 'LOGIN', JSON_OBJECT('email', 'john@aquarrance.com'), NOW()),
(1, 'PROFILE_UPDATE', JSON_OBJECT('field', 'email'), NOW()),
(2, 'LOGIN', JSON_OBJECT('email', 'sarah@aquarrance.com'), NOW())
ON DUPLICATE KEY UPDATE action=action;

-- Print confirmation
SELECT 'Test data has been seeded successfully!' as message;
SELECT 'Superadmins created:' as info;
SELECT username, email, created_at FROM superadmins;
SELECT 'Staff accounts created:' as info;
SELECT username, email, created_by_superadmin FROM admins;
SELECT 'Aquariums created:' as info;
SELECT aquarium_id, name, created_by_superadmin FROM aquariums;
