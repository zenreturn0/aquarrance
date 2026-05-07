# IoT Device Quick Reference

## Quick Setup (5 minutes)

### 1. Create IoT Device (via admin panel)
```bash
curl -X POST http://localhost:3001/api/iot/devices \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": 1,
    "iot_pin": "1234#",
    "device_name": "Tank 1 - Temperature",
    "aquarium_id": 5,
    "superadmin_id": 1
  }'
```

### 2. Test Device Login
```bash
curl -X POST http://localhost:3001/api/iot/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": 1,
    "iot_pin": "1234#"
  }'
```

### 3. Submit Sensor Data
```bash
curl -X POST http://localhost:3001/api/sensors \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": 1,
    "iot_pin": "1234#",
    "sensor": "temperature",
    "value": 25.5
  }'
```

### 4. View All Devices
```bash
curl "http://localhost:3001/api/iot/devices?superadmin_id=1"
```

---

## cURL Command Reference

### Create Device
```bash
curl -X POST http://localhost:3001/api/iot/devices \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": 1,
    "iot_pin": "PASSWORD",
    "device_name": "Device Name",
    "aquarium_id": 5,
    "superadmin_id": 1
  }'
```

### List Devices
```bash
curl "http://localhost:3001/api/iot/devices?superadmin_id=1"
```

### Get Single Device
```bash
curl "http://localhost:3001/api/iot/devices/1"
```

### Update Device
```bash
curl -X PUT http://localhost:3001/api/iot/devices/1 \
  -H "Content-Type: application/json" \
  -d '{
    "device_name": "New Name",
    "aquarium_id": 6,
    "iot_pin": "newpassword",
    "superadmin_id": 1
  }'
```

### Deactivate Device
```bash
curl -X PATCH http://localhost:3001/api/iot/devices/1/toggle \
  -H "Content-Type: application/json" \
  -d '{
    "is_active": false,
    "superadmin_id": 1
  }'
```

### Delete Device
```bash
curl -X DELETE http://localhost:3001/api/iot/devices/1 \
  -H "Content-Type: application/json" \
  -d '{"superadmin_id": 1}'
```

### Submit Sensor Data
```bash
curl -X POST http://localhost:3001/api/sensors \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": "001",
    "password": "1234#",
    "sensor": "temperature",
    "value": 25.5
  }'
```

### Get Sensor Readings
```bash
curl "http://localhost:3001/api/sensors/readings"
```

### Check Device Status
```bash
curl -X POST http://localhost:3001/api/iot/auth/status \
  -H "Content-Type: application/json" \
  -d '{
    "account_id": "001",
    "password": "1234#"
  }'
```

---

## JavaScript/Node.js Code Snippets

### Create Device
```javascript
const axios = require('axios');

async function createDevice() {
  try {
    const response = await axios.post('http://localhost:3001/api/iot/devices', {
      account_id: '001',
      password: '1234#',
      device_name: 'Tank 1 Sensor',
      aquarium_id: 5,
      superadmin_id: 1
    });
    console.log('Device created:', response.data.device);
  } catch (error) {
    console.error('Error:', error.response.data);
  }
}
```

### Submit Sensor Data
```javascript
async function submitSensor(accountId, password, sensorName, value) {
  try {
    const response = await axios.post('http://localhost:3001/api/sensors', {
      account_id: accountId,
      password: password,
      sensor: sensorName,
      value: parseFloat(value)
    });
    console.log('Success:', response.data);
  } catch (error) {
    console.error('Error:', error.response.data);
  }
}

// Usage:
submitSensor('001', '1234#', 'temperature', 25.5);
```

### Get Device List
```javascript
async function listDevices(superadminId) {
  try {
    const response = await axios.get('http://localhost:3001/api/iot/devices', {
      params: { superadmin_id: superadminId }
    });
    console.log('Devices:', response.data.devices);
  } catch (error) {
    console.error('Error:', error.response.data);
  }
}
```

---

## JavaScript/Fetch API (Browser)

### Submit Sensor Data
```javascript
const accountId = '001';
const password = '1234#';
const sensorName = 'temperature';
const value = 25.5;

fetch('http://localhost:3001/api/sensors', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    account_id: accountId,
    password: password,
    sensor: sensorName,
    value: value
  })
})
  .then(res => res.json())
  .then(data => console.log('Success:', data))
  .catch(err => console.error('Error:', err));
```

---

## Python Requests Library

### Submit Sensor Data
```python
import requests

url = 'http://localhost:3001/api/sensors'
payload = {
    'account_id': '001',
    'password': '1234#',
    'sensor': 'temperature',
    'value': 25.5
}

response = requests.post(url, json=payload)
print(response.json())
```

### List Devices
```python
import requests

url = 'http://localhost:3001/api/iot/devices'
params = {'superadmin_id': 1}

response = requests.get(url, params=params)
devices = response.json()['devices']
for device in devices:
    print(f"{device['account_id']}: {device['device_name']}")
```

### Create Device
```python
import requests

url = 'http://localhost:3001/api/iot/devices'
payload = {
    'account_id': '002',
    'password': '5678*',
    'device_name': 'Tank 2 pH Sensor',
    'aquarium_id': 5,
    'superadmin_id': 1
}

response = requests.post(url, json=payload)
print(response.json())
```

---

## Response Examples

### Success: Create Device (201)
```json
{
  "success": true,
  "message": "IoT device created successfully",
  "device": {
    "iot_device_id": 1,
    "account_id": "001",
    "device_name": "Tank 1 Sensor",
    "aquarium_id": 5
  }
}
```

### Success: Submit Sensor (201)
```json
{
  "message": "Sensor data saved successfully",
  "insertId": 123,
  "aquarium_id": 5,
  "sensor": "temperature",
  "value": 25.5
}
```

### Success: Device Login (200)
```json
{
  "success": true,
  "message": "IoT device authenticated successfully",
  "device": {
    "iot_device_id": 1,
    "account_id": "001",
    "device_name": "Tank 1 Sensor",
    "aquarium_id": 5
  }
}
```

### Error: Invalid Credentials (401)
```json
{
  "message": "Invalid password"
}
```

### Error: Missing Fields (400)
```json
{
  "message": "Missing required fields: account_id, password, sensor, value"
}
```

### Error: Device Inactive (401)
```json
{
  "message": "Invalid account_id or device is inactive"
}
```

---

## SQL Queries

### View All Devices
```sql
SELECT iot_device_id, account_id, device_name, aquarium_id, is_active, last_login, created_at
FROM iot_devices
ORDER BY created_at DESC;
```

### View Device by Account ID
```sql
SELECT * FROM iot_devices WHERE account_id = '001';
```

### View Devices for Specific Aquarium
```sql
SELECT * FROM iot_devices WHERE aquarium_id = 5 AND is_active = 1;
```

### View Last 10 Sensor Readings for Device
```sql
SELECT sr.reading_id, sr.sensor, sr.value, sr.created_at
FROM sensor_readings sr
WHERE sr.aquarium_id = (SELECT aquarium_id FROM iot_devices WHERE account_id = '001')
ORDER BY sr.created_at DESC
LIMIT 10;
```

### Get Device Statistics
```sql
SELECT 
  iot_device_id,
  account_id,
  device_name,
  is_active,
  last_login,
  DATEDIFF(NOW(), last_login) as days_since_login,
  (SELECT COUNT(*) FROM sensor_readings WHERE aquarium_id = iot_devices.aquarium_id) as total_readings
FROM iot_devices
ORDER BY last_login DESC;
```

### Deactivate Device
```sql
UPDATE iot_devices SET is_active = 0 WHERE account_id = '001';
```

### Change Device Password
```sql
UPDATE iot_devices SET password = '9999#' WHERE account_id = '001';
```

### Delete Old Device
```sql
DELETE FROM iot_devices WHERE iot_device_id = 1;
```

---

## Sample Device Setup

### Device 1: Temperature Sensor
```
account_id: "001"
password: "1234#"
device_name: "Tank 1 - Temperature"
aquarium_id: 5
```

### Device 2: pH Sensor
```
account_id: "002"
password: "5678*"
device_name: "Tank 1 - pH Level"
aquarium_id: 5
```

### Device 3: Clarity Sensor
```
account_id: "003"
password: "9999#"
device_name: "Tank 2 - Water Clarity"
aquarium_id: 6
```

---

## Testing Checklist

- [ ] Create device via API
- [ ] Login with device credentials
- [ ] Submit sensor data
- [ ] Verify data in database
- [ ] Check sensor readings API
- [ ] Update device settings
- [ ] Deactivate/reactivate device
- [ ] Check last_login timestamp
- [ ] Test invalid credentials
- [ ] Test with WiFi device (Arduino/Pi)

---

## Debugging

### Check Server Status
```bash
curl http://localhost:3001/health
```

### View Server Logs
```bash
tail -f console.log
```

### Test Database Connection
```bash
mysql -u root -p aquarrance_db
SELECT * FROM iot_devices;
```

### Check Device Credentials
```bash
mysql -u root -p aquarrance_db
SELECT account_id, device_name, is_active FROM iot_devices WHERE account_id = '001';
```

### View Latest Sensor Readings
```bash
mysql -u root -p aquarrance_db
SELECT * FROM sensor_readings ORDER BY created_at DESC LIMIT 10;
```

