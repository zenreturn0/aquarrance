-- Aquarrance Database Schema (PostgreSQL)
-- Run once against your Render Postgres DB (psql $DATABASE_URL -f database.sql).
-- Idempotent: re-running is a no-op once tables exist.

-- ============================================================
-- Core identity tables
-- ============================================================
CREATE TABLE IF NOT EXISTS superadmins (
  superadmin_id  SERIAL PRIMARY KEY,
  username       VARCHAR(100) UNIQUE NOT NULL,
  name           VARCHAR(255) NOT NULL,
  email          VARCHAR(255) UNIQUE NOT NULL,
  password       VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  iot_pin        VARCHAR(20),
  profile_image  VARCHAR(512),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  admin_id                SERIAL PRIMARY KEY,
  username                VARCHAR(100) UNIQUE NOT NULL,
  name                    VARCHAR(255) NOT NULL,
  email                   VARCHAR(255) UNIQUE NOT NULL,
  password                VARCHAR(255) NOT NULL,
  phone                   VARCHAR(20),
  iot_pin                 VARCHAR(20),
  profile_image           VARCHAR(512),
  is_active               BOOLEAN DEFAULT TRUE,
  created_by_superadmin   INT REFERENCES superadmins(superadmin_id),
  created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Aquariums + assignments
-- ============================================================
CREATE TABLE IF NOT EXISTS aquariums (
  aquarium_id             SERIAL PRIMARY KEY,
  name                    VARCHAR(255) NOT NULL,
  description             TEXT,
  location                VARCHAR(255),
  capacity                INT,
  water_type              VARCHAR(50) DEFAULT 'Fresh Water',
  fish_type               VARCHAR(255),
  is_active               BOOLEAN DEFAULT TRUE,
  created_by_superadmin   INT REFERENCES superadmins(superadmin_id),
  created_by_admin        INT REFERENCES admins(admin_id),
  created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_aquariums (
  assignment_id  SERIAL PRIMARY KEY,
  admin_id       INT NOT NULL REFERENCES admins(admin_id) ON DELETE CASCADE,
  aquarium_id    INT NOT NULL REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  assigned_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_by    INT REFERENCES superadmins(superadmin_id),
  CONSTRAINT unique_admin_aquarium UNIQUE (admin_id, aquarium_id)
);

CREATE TABLE IF NOT EXISTS archived_aquariums (
  archive_id              SERIAL PRIMARY KEY,
  original_aquarium_id    INT REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  name                    VARCHAR(255) NOT NULL,
  description             TEXT,
  location                VARCHAR(255),
  capacity                INT,
  fish_type               VARCHAR(255),
  created_by_superadmin   INT REFERENCES superadmins(superadmin_id),
  created_by_admin        INT REFERENCES admins(admin_id),
  archived_by             INT,
  archived_by_role        VARCHAR(20) DEFAULT 'admin' CHECK (archived_by_role IN ('superadmin', 'admin')),
  archived_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  original_created_at     TIMESTAMP NULL
);

-- ============================================================
-- Tasks + reports
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_tasks (
  task_id        SERIAL PRIMARY KEY,
  admin_id       INT REFERENCES admins(admin_id) ON DELETE CASCADE,
  aquarium_id    INT REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  title          VARCHAR(255) NOT NULL,
  description    TEXT,
  priority       VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status         VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  due_date       DATE,
  frequency      VARCHAR(50),
  created_by     INT REFERENCES superadmins(superadmin_id),
  completed_at   TIMESTAMP NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_reports (
  report_id      SERIAL PRIMARY KEY,
  admin_id       INT NOT NULL REFERENCES admins(admin_id) ON DELETE CASCADE,
  aquarium_id    INT NOT NULL REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  note           TEXT NOT NULL,
  status         VARCHAR(20) DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'reviewed')),
  reviewed_by    INT REFERENCES superadmins(superadmin_id),
  reviewed_at    TIMESTAMP NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks_images (
  id              SERIAL PRIMARY KEY,
  task_id         INT NOT NULL REFERENCES admin_tasks(task_id) ON DELETE CASCADE,
  image_filename  VARCHAR(255) NOT NULL,
  image_path      VARCHAR(512) NOT NULL,
  uploaded_by     INT REFERENCES admins(admin_id) ON DELETE SET NULL,
  uploaded_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  file_size       INT,
  mime_type       VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS idx_tasks_images_task_id ON tasks_images(task_id);

-- ============================================================
-- Audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_trail (
  audit_id        SERIAL PRIMARY KEY,
  superadmin_id   INT NOT NULL REFERENCES superadmins(superadmin_id),
  action          VARCHAR(100),
  details         JSONB,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_superadmin_id ON audit_trail(superadmin_id);
CREATE INDEX IF NOT EXISTS idx_audit_action        ON audit_trail(action);
CREATE INDEX IF NOT EXISTS idx_audit_created_at    ON audit_trail(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_super_created ON audit_trail(superadmin_id, created_at);

CREATE TABLE IF NOT EXISTS admin_audit_trail (
  audit_id    SERIAL PRIMARY KEY,
  admin_id    INT NOT NULL REFERENCES admins(admin_id),
  action      VARCHAR(100),
  details     JSONB,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_admin_id   ON admin_audit_trail(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_action     ON admin_audit_trail(action);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created_at ON admin_audit_trail(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_audit_admin_cr   ON admin_audit_trail(admin_id, created_at);

-- ============================================================
-- Company settings
-- ============================================================
CREATE TABLE IF NOT EXISTS company_settings (
  setting_id     SERIAL PRIMARY KEY,
  superadmin_id  INT NOT NULL UNIQUE REFERENCES superadmins(superadmin_id) ON DELETE CASCADE,
  company_name   VARCHAR(255),
  company_logo   VARCHAR(500),
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Sensor readings
-- ============================================================
CREATE TABLE IF NOT EXISTS sensor_readings (
  reading_id   SERIAL PRIMARY KEY,
  aquarium_id  INT NOT NULL REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  sensor       VARCHAR(32) NOT NULL,
  value        DECIMAL(10,3) NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_aquarium_sensor_time
  ON sensor_readings(aquarium_id, sensor, created_at);

-- ============================================================
-- Chatbot sessions + messages
-- ============================================================
CREATE TABLE IF NOT EXISTS chat_sessions (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL,
  user_role   VARCHAR(20) NOT NULL CHECK (user_role IN ('superadmin', 'admin')),
  title       VARCHAR(255) DEFAULT 'Chat Session',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_sessions(user_id, user_role, updated_at);

CREATE TABLE IF NOT EXISTS chatbot_messages (
  id            SERIAL PRIMARY KEY,
  session_id    INT REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_id       INT NOT NULL,
  user_role     VARCHAR(20) NOT NULL CHECK (user_role IN ('superadmin', 'admin')),
  message_type  VARCHAR(10) NOT NULL CHECK (message_type IN ('user', 'bot')),
  content       TEXT NOT NULL,
  link          VARCHAR(512) NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_chatbot_user    ON chatbot_messages(user_id, user_role, created_at);
CREATE INDEX IF NOT EXISTS idx_chatbot_session ON chatbot_messages(session_id, created_at);

-- ============================================================
-- IoT devices
-- ============================================================
CREATE TABLE IF NOT EXISTS iot_devices (
  iot_device_id           SERIAL PRIMARY KEY,
  account_id              VARCHAR(50) UNIQUE NOT NULL,
  password                VARCHAR(255) NOT NULL,
  device_name             VARCHAR(255),
  aquarium_id             INT REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  is_active               BOOLEAN DEFAULT TRUE,
  created_by_superadmin   INT REFERENCES superadmins(superadmin_id) ON DELETE CASCADE,
  last_login              TIMESTAMP NULL,
  created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_iot_account_id   ON iot_devices(account_id);
CREATE INDEX IF NOT EXISTS idx_iot_aquarium_id  ON iot_devices(aquarium_id);

-- ============================================================
-- updated_at triggers (Postgres has no ON UPDATE CURRENT_TIMESTAMP)
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'superadmins', 'admins', 'aquariums', 'admin_tasks', 'admin_reports',
    'company_settings', 'chat_sessions', 'iot_devices'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t, t
    );
  END LOOP;
END $$;
