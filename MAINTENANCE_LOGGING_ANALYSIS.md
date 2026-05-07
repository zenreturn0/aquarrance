# Maintenance Logging System Analysis - Aquarrance

## Executive Summary
The Aquarrance system currently has **limited water change tracking**. While maintenance tasks are managed in `admin_tasks` table and water quality sensor data is stored in `sensor_readings`, there is **NO dedicated endpoint to log water change events persistently**. The Analytics component's "Water Change" button only shows an alert without database persistence.

---

## 1. Current Database Structure

### Tables Relevant to Maintenance

#### `admin_tasks` (Lines 1845-1880 in server.js)
Stores recurring maintenance tasks assigned to employees.
```sql
CREATE TABLE admin_tasks (
  task_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT,
  aquarium_id INT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  status ENUM('pending', 'completed') DEFAULT 'pending',
  due_date DATE,
  frequency VARCHAR(50),        -- 'daily', 'weekly', etc.
  created_by INT,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES superadmins(superadmin_id)
)
```
**Use Case**: Generic maintenance tasks like "Check water parameters", "Clean filter"

#### `admin_reports` (Lines 1906-1924 in server.js)
Stores daily notes from employees about aquarium status.
```sql
CREATE TABLE admin_reports (
  report_id INT PRIMARY KEY AUTO_INCREMENT,
  admin_id INT NOT NULL,
  aquarium_id INT NOT NULL,
  note TEXT NOT NULL,           -- Free-form text
  status ENUM('draft', 'submitted', 'reviewed') DEFAULT 'submitted',
  reviewed_by INT,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES superadmins(superadmin_id)
)
```
**Current Usage**: Example from database.sql - *"Slight ammonia increase, performed water change"*
**Problem**: Water change mentioned in text field, not tracked as a distinct event

#### `sensor_readings` (Lines 1878-1892 in server.js)
Time-series storage for water quality measurements.
```sql
CREATE TABLE sensor_readings (
  reading_id INT PRIMARY KEY AUTO_INCREMENT,
  aquarium_id INT NOT NULL,
  sensor VARCHAR(32) NOT NULL,   -- 'pH', 'temperature', 'TDS', 'ammonia', 'turbidity'
  value DECIMAL(10,3) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_aquarium_sensor_time (aquarium_id, sensor, created_at),
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE
)
```
**Use Case**: Stores sensor data from IoT devices (Arduino/ESP)
**Gap**: No connection between water changes and sensor improvements

#### `audit_trail` / `admin_audit_trail` (Lines 1825-1839 in server.js)
Action logging for compliance.
```sql
CREATE TABLE audit_trail (
  audit_id INT PRIMARY KEY AUTO_INCREMENT,
  superadmin_id INT NOT NULL,
  action VARCHAR(100),           -- e.g., 'TASK_CREATE', 'TASK_UPDATE'
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```
**Current**: Records task creation/updates, NOT water change events

---

## 2. Current Maintenance API Endpoints

All endpoints are in [server.js (lines 1831-2010)](server.js)

### ✅ GET `/api/maintenance/tasks`
**Purpose**: Fetch all maintenance tasks (general maintenance, not water changes)

**Query Parameters**:
- `role` (required): Either `'superadmin'` or `'admin'`

**Response** (line 1864):
```json
{
  "ok": true,
  "tasks": [
    {
      "id": 1,
      "title": "Check water parameters - Aquarium 1",
      "description": "Test pH, TDS, Ammonia levels",
      "frequency": "daily",
      "completed": false,
      "lastCompleted": "2026-01-20",
      "nextDue": "2026-01-21",
      "aquariumId": 1,
      "aquariumName": "Aquarium 1"
    }
  ]
}
```

**Called From**: Maintenance.jsx (line 39), Dashboard.jsx (line 187)

---

### ✅ POST `/api/maintenance/tasks`
**Purpose**: Create a new maintenance task (superadmin only)

**Permission**: Superadmin only (line 1886: `if (role !== 'superadmin')`)

**Request Body** (from Maintenance.jsx line 105):
```json
{
  "title": "Check water parameters",
  "description": "Test pH, TDS, Ammonia levels",
  "frequency": "daily",
  "dueDate": "2026-01-21",
  "aquariumId": 1,
  "role": "superadmin",
  "createdById": 5
}
```

**Response** (line 1900):
```json
{
  "ok": true,
  "taskId": 42,
  "message": "Task created"
}
```

---

### ✅ PUT `/api/maintenance/tasks/{taskId}`
**Purpose**: Mark a task as completed/pending (NOT for water changes)

**Permission**: Superadmin only (line 1920: `if (role !== 'superadmin')`)

**Request Body** (from Maintenance.jsx line 54):
```json
{
  "status": "completed",    -- or "pending"
  "userId": 5,
  "role": "superadmin"
}
```

**Processing** (line 1925-1932):
```javascript
UPDATE admin_tasks 
SET status = ?, 
    completed_at = NOW(),   -- set if 'completed'
    updated_at = NOW()
WHERE task_id = ?
```

---

### ✅ PATCH `/api/maintenance/tasks/{taskId}`
**Purpose**: Edit task details (title, frequency, due date, etc.)

**Permission**: Superadmin only

**Not relevant for water change logging**

---

### ✅ DELETE `/api/maintenance/tasks/{taskId}`
**Purpose**: Remove a maintenance task

**Permission**: Superadmin only

**Not relevant for water change logging**

---

### 📊 GET `/api/analytics/readings`
**Purpose**: Fetch sensor data for charts

**Query Parameters** (line 964):
- `aquarium_id` (required): Aquarium ID
- `timeRange` (optional): 'daily' | 'weekly' | 'monthly' (default: 'daily')

**Response** (line 1020):
```json
{
  "ok": true,
  "pH": [6.8, 7.0, 6.9, ...],
  "Temperature": [24.5, 25.1, 24.8, ...],
  "TDS": [300, 315, 320, ...],
  "Ammonia": [0.02, 0.03, 0.01, ...],
  "mode": "db"
}
```

**Called From**: Analytics.jsx (line 85)

---

## 3. How Water Changes Are Currently "Tracked" (NOT TRACKED)

### Problem Location: Analytics.jsx (Line 481)

```javascript
const handleWaterChange = () => {
  if (!selectedAquarium || selectedAquarium === 'all') {
    alert('Please select an aquarium first');
    return;
  }
  const today = new Date().toISOString().split('T')[0];
  alert(`Water change logged for aquarium on ${today}.\n\nThis would normally be saved to the maintenance log.`);
};
```

**Issues**:
1. ✗ Only shows an alert
2. ✗ Does NOT make any API call
3. ✗ Does NOT persist to database
4. ✗ No timestamp, admin ID, or percentage tracked
5. ✗ No correlation with sensor improvements

---

## 4. Analytics Component Integration Points

### Current Button Implementation (Line 690-691 in Analytics.jsx)
```jsx
<button className="rec-action-btn water-change" 
        onClick={handleWaterChange} 
        title="Log water change">
  <span>💧</span> Water Change
</button>
```

**Related Functions**:
- `handleGetHelp()` - Shows alert only (line 489)
- `handleViewHistory()` - Shows alert only (line 485)
- `getAnalyticsSummary()` - Analyzes current water quality (line 206-380)

**Water Quality Threshold Logic** (lines 208-372):
- Triggers "Water quality declining" recommendation when:
  - Ammonia > 0.08 mg/L
  - TDS > 600 ppm
  - Turbidity > 5 NTU
  - Temperature outside 24-28°C

---

## 5. Architecture Gap Analysis

### Missing Components

| Feature | Status | Required For |
|---------|--------|--------------|
| `water_change_log` table | ❌ Missing | Event persistence |
| POST `/api/maintenance/water-change` endpoint | ❌ Missing | Analytics button integration |
| Water change event tracking | ❌ Missing | Audit trail & history |
| Percentage/volume tracking | ❌ Missing | Maintenance recommendations |
| Pre/post-change sensor correlation | ❌ Missing | Analytics (verify improvement) |
| Water change history view | ❌ Missing | User interface |

---

## 6. Recommended Implementation Path

### Option A: Dedicated Water Change Log (RECOMMENDED)

#### 1. Create New Table
```sql
CREATE TABLE water_change_logs (
  log_id INT PRIMARY KEY AUTO_INCREMENT,
  aquarium_id INT NOT NULL,
  admin_id INT NOT NULL,
  percentage_changed INT DEFAULT 25,          -- % of tank water replaced
  notes TEXT,
  temperature_before DECIMAL(5,2),
  temperature_after DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE SET NULL,
  INDEX idx_aquarium_time (aquarium_id, created_at)
);
```

#### 2. Add Backend Endpoint (server.js)
```javascript
POST /api/maintenance/water-change
{
  "aquarium_id": 1,
  "admin_id": 5,
  "percentage_changed": 25,
  "notes": "Routine maintenance",
  "role": "admin"
}
↓
INSERT into water_change_logs (aquarium_id, admin_id, percentage_changed, notes, created_at)
VALUES (1, 5, 25, "Routine maintenance", NOW());
```

#### 3. Update Analytics.jsx
```javascript
const handleWaterChange = async () => {
  if (!selectedAquarium || selectedAquarium === 'all') {
    alert('Please select an aquarium first');
    return;
  }
  
  try {
    const response = await fetch('/api/maintenance/water-change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        aquarium_id: selectedAquarium,
        admin_id: user?.id,
        percentage_changed: 25,      // Could be user input
        notes: 'Water change logged from Analytics',
        role: user?.role
      })
    });
    const data = await response.json();
    if (data.ok) {
      alert('✓ Water change logged successfully');
      // Optionally refresh analytics data
      await fetchAnalyticsData(selectedAquarium);
    }
  } catch (error) {
    console.error('Error logging water change:', error);
    alert('✗ Failed to log water change');
  }
};
```

---

### Option B: Use admin_reports Table (Alternative)

If not creating dedicated table, use `admin_reports` with a type distinction:

```sql
-- Add type column
ALTER TABLE admin_reports ADD COLUMN type ENUM('general', 'water_change') DEFAULT 'general';

-- Insert water change
INSERT INTO admin_reports (admin_id, aquarium_id, note, type, status)
VALUES (5, 1, 'Water change - 25% replaced', 'water_change', 'submitted');
```

---

## 7. Data Flow After Implementation

```
Analytics Component (water change button)
         ↓
POST /api/maintenance/water-change
         ↓
server.js endpoint validation
         ↓
Insert into water_change_logs table
         ↓
Audit trail entry created
         ↓
✓ Response: { ok: true, log_id: 123 }
         ↓
Refresh sensor readings to show impact
         ↓
Display confirmation to user
```

---

## 8. Key Files Reference

| File | Purpose | Key Lines |
|------|---------|-----------|
| [server.js](server.js) | Backend API routes | 1831-2010 (maintenance), 960-1070 (analytics) |
| [database.sql](database.sql) | Schema definition | 1-160 |
| [Maintenance.jsx](public/js/components/Maintenance.jsx) | Task management UI | 1-400 |
| [Analytics.jsx](public/js/components/Analytics.jsx) | Water quality charts | 1-750 |
| [App.jsx](public/js/App.jsx) | Main component router | 1-250 |

---

## 9. User Permissions

### Current Authorization
- **Superadmin**: Can create/edit/delete tasks, mark completed
- **Admin/Employee**: Can view tasks and submit reports only
- **No role distinction** for water change logging

### Recommended
- **Both roles** can log water changes
- **Only superadmin** can delete/edit water change logs
- **All** logged to audit trail

---

## Summary

**Status**: Water change logging is a **stub/placeholder** with alert-only UI.

**What Works**:
- ✅ Task management (general maintenance)
- ✅ Admin reports (free-form notes)
- ✅ Sensor readings storage
- ✅ Analytics visualization

**What's Missing**:
- ❌ Water change event logging
- ❌ API endpoint for water change persistence
- ❌ Dedicated database table
- ❌ Integration between Analytics button and database
- ❌ Water change history retrieval

**To Fix**: Implement Option A (dedicated water_change_logs table + API endpoint + Analytics integration)
