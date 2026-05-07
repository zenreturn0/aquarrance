# IoT Device Integration Guide

## Overview

Your Aquarrance system now supports IoT devices (like 4x4 keypads with sensors) that can securely log in and submit sensor readings. Each device has:
- **Account ID** - Unique numeric identifier that maps to a superadmin or admin account (e.g., 1, 2, 5)
- **IoT PIN** - Security password for keypad devices (e.g., "1234#") - numbers, *, # only
- **Associated Aquarium** - Which tank the device monitors

## How It Works

### For IoT Device (e.g., 4x4 Keypad)

1. **On Startup**: Device stores account_id and iot_pin (entered via keypad or hardcoded)
   - account_id must be a superadmin_id or admin_id from your account system
   - iot_pin is set when the account was created (numbers, *, # only)
   
2. **Login Flow** (optional - for verification):
   ```
   POST /api/iot/auth/login
   {
     "account_id": 1,
     "iot_pin": "1234#"
   }
   ```
   Response returns account info
   
3. **Submit Sensor Data**:
   ```
   POST /api/sensors
   {
     "account_id": 1,
     "iot_pin": "1234#",
     "sensor": "temperature",
     "value": 25.5
   }
   ```
   Server automatically associates reading with the correct aquarium based on account_id

### For System Administrator (Web Dashboard)

1. **Create IoT Device**:
   ```
   POST /api/iot/devices
   {
     "account_id": 1,
     "iot_pin": "1234#",
     "device_name": "Tank 1 - Temperature Sensor",
     "aquarium_id": 5,
     "superadmin_id": 1
   }
   ```

2. **View All Devices**:
   ```
   GET /api/iot/devices?superadmin_id=1
   ```

3. **Update Device** (change iot_pin, reassign aquarium, etc):
   ```
   PUT /api/iot/devices/1
   {
     "device_name": "New Device Name",
     "aquarium_id": 6,
     "iot_pin": "5678*",
     "superadmin_id": 1
   }
   ```

4. **Toggle Device Active/Inactive**:
   ```
   PATCH /api/iot/devices/1/toggle
   {
     "is_active": false,
     "superadmin_id": 1
   }
   ```

5. **Delete Device**:
   ```
   DELETE /api/iot/devices/1
   {
     "superadmin_id": 1
   }
   ```

## API Endpoints Reference

### Authentication Endpoints

#### POST /api/iot/auth/login
Authenticate IoT device using account_id and iot_pin, returns account info

**Request:**
```json
{
  "account_id": 1,
  "iot_pin": "1234#"
}
```

**Response (Success 200):**
```json
{
  "success": true,
  "message": "IoT device authenticated successfully",
  "account": {
    "account_type": "superadmin",
    "account_id": 1,
    "username": "admin_user",
    "name": "Admin Name"
  }
}
```

**Response (Failure):**
- `400` - Missing account_id or iot_pin
- `401` - Invalid credentials or account inactive

---

#### POST /api/iot/auth/status
Check account status without submitting sensor data

**Request:**
```json
{
  "account_id": 1,
  "iot_pin": "1234#"
}
```

**Response (Success 200):**
```json
{
  "success": true,
  "account": {
    "account_type": "superadmin",
    "account_id": 1,
    "username": "admin_user",
    "name": "Admin Name",
    "status": "active"
  }
}
```

---

### Sensor Data Endpoints

#### POST /api/sensors
Submit sensor reading from IoT device (REQUIRES AUTHENTICATION)

**Request:**
```json
{
  "account_id": "001",
  "password": "1234#",
  "sensor": "temperature",
  "value": 25.5
}
```

**Optional: Override aquarium (if device not assigned to specific tank):**
```json
{
  "account_id": "001",
  "password": "1234#",
  "sensor": "temperature",
  "value": 25.5,
  "aquarium_id": 5
}
```

**Response (Success 201):**
```json
{
  "message": "Sensor data saved successfully",
  "insertId": 123,
  "aquarium_id": 5,
  "sensor": "temperature",
  "value": 25.5
}
```

**Response (Failure):**
- `400` - Missing required fields or invalid data
- `401` - Invalid account_id/password
- `404` - Aquarium not found or inactive

---

#### GET /api/sensors/readings
Get latest 50 sensor readings (all aquariums)

**Response:**
```json
{
  "total": 50,
  "readings": [
    {
      "reading_id": 123,
      "aquarium_id": 5,
      "aquarium_name": "Main Aquarium",
      "sensor": "temperature",
      "value": 25.5,
      "created_at": "2026-05-06T10:30:45.000Z"
    }
  ]
}
```

---

### Device Management Endpoints (Admin Only)

#### POST /api/iot/devices
Create new IoT device

**Request:**
```json
{
  "account_id": "001",
  "password": "1234#",
  "device_name": "Tank 1 Sensor",
  "aquarium_id": 5,
  "superadmin_id": 1
}
```

**Response (Success 201):**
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

---

#### GET /api/iot/devices?superadmin_id=1
List all IoT devices created by superadmin

**Response:**
```json
{
  "success": true,
  "devices": [
    {
      "iot_device_id": 1,
      "account_id": "001",
      "device_name": "Tank 1 Sensor",
      "aquarium_id": 5,
      "is_active": true,
      "last_login": "2026-05-06T10:30:45.000Z",
      "created_at": "2026-05-01T09:00:00.000Z"
    }
  ],
  "total": 1
}
```

---

#### GET /api/iot/devices/:iot_device_id
Get single device details

**Response:**
```json
{
  "success": true,
  "device": {
    "iot_device_id": 1,
    "account_id": "001",
    "device_name": "Tank 1 Sensor",
    "aquarium_id": 5,
    "is_active": true,
    "last_login": "2026-05-06T10:30:45.000Z",
    "created_at": "2026-05-01T09:00:00.000Z"
  }
}
```

---

#### PUT /api/iot/devices/:iot_device_id
Update device settings

**Request (update any of these):**
```json
{
  "device_name": "New Name",
  "aquarium_id": 6,
  "password": "5678*",
  "superadmin_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "IoT device updated successfully"
}
```

---

#### PATCH /api/iot/devices/:iot_device_id/toggle
Activate or deactivate device (prevents login)

**Request:**
```json
{
  "is_active": false,
  "superadmin_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "IoT device deactivated successfully"
}
```

---

#### DELETE /api/iot/devices/:iot_device_id
Permanently delete device

**Request:**
```json
{
  "superadmin_id": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "IoT device deleted successfully"
}
```

---

## Example: Arduino/Microcontroller Code

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "YourWiFi";
const char* WIFI_PASSWORD = "YourPassword";
const char* API_URL = "http://192.168.1.100:3001/api/sensors";

const char* ACCOUNT_ID = "001";
const char* PASSWORD = "1234#";

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi Connected!");
}

void loop() {
  if(WiFi.connected()) {
    HTTPClient http;
    
    // Read sensor value (example: temperature)
    float temperature = readTemperatureSensor();
    
    // Create JSON payload
    StaticJsonDocument<200> doc;
    doc["account_id"] = ACCOUNT_ID;
    doc["password"] = PASSWORD;
    doc["sensor"] = "temperature";
    doc["value"] = temperature;
    
    String payload;
    serializeJson(doc, payload);
    
    // Send to server
    http.begin(API_URL);
    http.addHeader("Content-Type", "application/json");
    
    int httpResponseCode = http.POST(payload);
    
    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.println("Response: " + response);
    } else {
      Serial.println("Error: " + String(httpResponseCode));
    }
    
    http.end();
  }
  
  delay(60000); // Send every minute
}

float readTemperatureSensor() {
  // Your sensor reading code here
  return 25.5;
}
```

---

## Example: Python (Raspberry Pi / Linux)

```python
import requests
import json
import time
from datetime import datetime

API_URL = "http://localhost:3001/api/sensors"
ACCOUNT_ID = "001"
PASSWORD = "1234#"

def submit_sensor_reading(sensor_name, value):
    headers = {
        "Content-Type": "application/json"
    }
    
    payload = {
        "account_id": ACCOUNT_ID,
        "password": PASSWORD,
        "sensor": sensor_name,
        "value": value
    }
    
    try:
        response = requests.post(API_URL, json=payload, headers=headers)
        
        if response.status_code == 201:
            print(f"✓ Success: {response.json()['message']}")
        else:
            print(f"✗ Error ({response.status_code}): {response.json()['message']}")
            
    except Exception as e:
        print(f"Connection error: {e}")

def read_temperature_sensor():
    # Your sensor code here
    return 25.5

if __name__ == "__main__":
    while True:
        temp = read_temperature_sensor()
        print(f"[{datetime.now()}] Submitting temperature: {temp}°C")
        submit_sensor_reading("temperature", temp)
        time.sleep(60)  # Submit every 60 seconds
```

---

## Database Schema

### iot_devices Table

```sql
CREATE TABLE iot_devices (
  iot_device_id INT PRIMARY KEY AUTO_INCREMENT,
  account_id VARCHAR(50) UNIQUE NOT NULL,        -- Device login ID (e.g., "001")
  password VARCHAR(255) NOT NULL,                -- Device password
  device_name VARCHAR(255),                      -- Friendly name (e.g., "Tank 1 Sensor")
  aquarium_id INT,                               -- Which tank this device monitors
  is_active BOOLEAN DEFAULT TRUE,                -- Device enabled/disabled
  created_by_superadmin INT NOT NULL,            -- Who created this device
  last_login TIMESTAMP NULL,                     -- Last successful login timestamp
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## Security Considerations

⚠️ **Important**: The current implementation uses plain-text passwords. For production:

1. **Hash Passwords**: Use bcrypt or similar
   ```javascript
   const bcrypt = require('bcrypt');
   const hashedPassword = await bcrypt.hash(password, 10);
   ```

2. **Use JWT Tokens**: After login, issue tokens instead of sending password each time
   ```javascript
   const token = jwt.sign({ iot_device_id, account_id }, SECRET_KEY);
   // Then send token in Authorization header
   ```

3. **Rate Limiting**: Prevent brute-force attacks on login endpoint

4. **HTTPS**: Always use HTTPS in production

5. **Data Encryption**: Encrypt sensitive data in transit

---

## Troubleshooting

### IoT Device Can't Connect
- Check account_id and password are correct
- Verify device is marked `is_active = true`
- Check server is running on correct port

### Sensor Data Not Saved
- Verify IoT credentials are correct
- Confirm aquarium_id is valid and active
- Check server logs for detailed errors

### Device Authentication Fails
- Ensure account_id exists in database
- Verify password matches exactly
- Check device is not deactivated

---

## Support

For issues or questions, check:
1. Server console logs: `node server.js`
2. Database: `SELECT * FROM iot_devices;`
3. API responses for error messages

