-- Water Change Logs Table
-- Tracks water change events for each aquarium with details

CREATE TABLE IF NOT EXISTS water_change_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  aquarium_id INT NOT NULL,
  admin_id INT NOT NULL,
  logged_date DATE NOT NULL,
  logged_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  percentage_changed INT DEFAULT 25,
  notes TEXT,
  pre_change_reading JSON,
  post_change_reading JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id),
  FOREIGN KEY (admin_id) REFERENCES users(id),
  INDEX idx_aquarium_date (aquarium_id, logged_date),
  INDEX idx_admin (admin_id),
  INDEX idx_logged_time (logged_time DESC)
);
