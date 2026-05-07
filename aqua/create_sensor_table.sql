-- Create sensor_readings table for IoT device data
USE aquarrance_db;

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

-- Create a simple view to get latest sensor readings
CREATE OR REPLACE VIEW latest_sensor_readings AS
SELECT 
  a.aquarium_id,
  a.name as aquarium_name,
  sr.sensor,
  sr.value,
  sr.created_at
FROM sensor_readings sr
JOIN aquariums a ON sr.aquarium_id = a.aquarium_id
WHERE sr.created_at = (
  SELECT MAX(created_at) 
  FROM sensor_readings sr2 
  WHERE sr2.aquarium_id = sr.aquarium_id 
  AND sr2.sensor = sr.sensor
)
ORDER BY sr.created_at DESC;
