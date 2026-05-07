# IoT Device Login & Authentication Flow

## Overview

Your IoT devices (like 4x4 keypads with sensors) authenticate using:
1. **account_id** - A superadmin_id or admin_id from your system
2. **iot_pin** - A security PIN (numbers, *, # only)

Once authenticated, the device can submit sensor data with that account_id and iot_pin.

---

## How It Works

### Step 1: Set Up Account in System

When you create a superadmin or admin account in your system, you set their `iot_pin` field. This PIN is used by IoT devices to authenticate.

Example: Create a superadmin with ID=1 and iot_pin="1234#"

---

### Step 2: IoT Device Stores Credentials

Your IoT device (keypad with sensors) stores:
- **account_id**: `1` (the superadmin/admin ID)
- **iot_pin**: `"1234#"` (the PIN password)

These can be:
- Hardcoded in the device firmware
- Entered via the keypad itself
- Set via a configuration interface

---

### Step 3: IoT Device Authenticates (Optional)

Device can verify credentials before submitting data:

```bash
POST /api/iot/auth/login
{
  "account_id": 1,
  "iot_pin": "1234#"
}
```

**Response:**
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

---

### Step 4: IoT Device Submits Sensor Data

Device sends sensor readings with account credentials. The server automatically knows which account/aquarium to associate the data with:

```bash
POST /api/sensors
{
  "account_id": 1,
  "iot_pin": "1234#",
  "sensor": "temperature",
  "value": 25.5,
  "aquarium_id": 5
}
```

**How it works:**
1. Server validates account_id and iot_pin match
2. Server checks if account is active
3. Server associates reading with the correct account
4. If aquarium_id provided, uses it; if not, uses account's default aquarium
5. Reading is stored in sensor_readings table

**Response:**
```json
{
  "success": true,
  "message": "Sensor data saved successfully",
  "reading": {
    "reading_id": 42,
    "aquarium_id": 5,
    "sensor": "temperature",
    "value": 25.5,
    "created_at": "2026-05-06T10:30:45.000Z"
  }
}
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────┐
│ IoT Device (Keypad + Temperature Sensor)            │
│                                                     │
│ Stored: account_id=1, iot_pin="1234#"             │
└────────────────────────┬────────────────────────────┘
                         │
                         │ POST /api/sensors
                         │ { account_id: 1, 
                         │   iot_pin: "1234#",
                         │   sensor: "temperature",
                         │   value: 25.5 }
                         ▼
┌──────────────────────────────────────────────────────┐
│ Server (Backend API)                                │
│                                                      │
│ 1. Validate account_id exists (lookup superadmin/   │
│    admin table)                                      │
│ 2. Verify iot_pin matches                           │
│ 3. Check if account is active                       │
│ 4. Get account's aquarium_id if needed              │
│ 5. Save sensor reading to sensor_readings table     │
└──────────────────────────────────────────────────────┘
                         │
                         │ Response: {success, reading_id}
                         ▼
┌────────────────────────────────────────────────────┐
│ IoT Device                                          │
│                                                    │
│ Receives confirmation, stores locally if needed    │
└────────────────────────────────────────────────────┘
```

---

## Complete Workflow Examples

### Example 1: Device Periodically Submits Temperature

```javascript
// Device firmware (pseudocode)
const ACCOUNT_ID = 1;
const IOT_PIN = "1234#";

function submitTemperature() {
  const temp = readTemperatureSensor();
  
  fetch('http://server:3001/api/sensors', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      account_id: ACCOUNT_ID,
      iot_pin: IOT_PIN,
      sensor: 'temperature',
      value: temp,
      aquarium_id: 5  // optional
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      console.log('Temperature saved:', data.reading_id);
    } else {
      console.error('Error:', data.message);
    }
  });
}

// Call every 5 minutes
setInterval(submitTemperature, 5 * 60 * 1000);
```

### Example 2: Device Checks Status Before Sending

```javascript
// Device firmware (pseudocode)
async function checkStatusThenSubmit() {
  // First check if credentials are valid
  const loginRes = await fetch('http://server:3001/api/iot/auth/login', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      account_id: ACCOUNT_ID,
      iot_pin: IOT_PIN
    })
  });
  
  const loginData = await loginRes.json();
  
  if (loginData.success) {
    console.log('Account valid, status:', loginData.account.status);
    
    // Now submit sensor data
    const sensorRes = await fetch('http://server:3001/api/sensors', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        account_id: ACCOUNT_ID,
        iot_pin: IOT_PIN,
        sensor: 'temperature',
        value: 25.5
      })
    });
    
    const sensorData = await sensorRes.json();
    if (sensorData.success) {
      console.log('Reading saved with ID:', sensorData.reading.reading_id);
    }
  } else {
    console.error('Authentication failed:', loginData.message);
  }
}
```

---

## Server-Side Validation

When a device sends sensor data, the server:

1. **Validates Required Fields**
   ```javascript
   if (!account_id || !iot_pin || !sensor || value === undefined) {
     return 400 error
   }
   ```

2. **Validates Data Format**
   ```javascript
   // PIN format: numbers, *, # only
   if (!/^[0-9*#]+$/.test(iot_pin)) {
     return 400 error
   }
   
   // Value must be a number
   if (isNaN(parseFloat(value))) {
     return 400 error
   }
   ```

3. **Authenticates Account**
   ```javascript
   // Look up superadmin first
   SELECT superadmin_id, iot_pin FROM superadmins WHERE superadmin_id = ?
   
   // If not found, look up admin
   SELECT admin_id, iot_pin, is_active FROM admins WHERE admin_id = ?
   
   // Verify PIN matches
   if (account.iot_pin !== iot_pin) {
     return 401 Unauthorized
   }
   ```

4. **Checks Account Status**
   ```javascript
   // For admins, must be active
   if (account_type === 'admin' && !is_active) {
     return 401 Unauthorized
   }
   ```

5. **Determines Aquarium**
   ```javascript
   // If device sent aquarium_id, use it
   // Otherwise, get admin's assigned aquarium
   // Otherwise, reject (must have aquarium)
   ```

6. **Saves to Database**
   ```sql
   INSERT INTO sensor_readings 
   (aquarium_id, sensor, value, created_at) 
   VALUES (?, ?, ?, CURRENT_TIMESTAMP)
   ```

---

## Error Handling

### Missing Required Fields (400)
```json
{
  "message": "Missing required fields: account_id, iot_pin, sensor, value"
}
```

### Invalid PIN Format (400)
```json
{
  "message": "Invalid PIN format. Use numbers (0-9), * and # only"
}
```

### Invalid account_id (401)
```json
{
  "message": "Invalid account_id or IoT PIN"
}
```

### Invalid PIN (401)
```json
{
  "message": "Invalid IoT PIN"
}
```

### Account Inactive (401)
```json
{
  "message": "Admin account is inactive"
}
```

### Aquarium Not Found (404)
```json
{
  "message": "Aquarium not found or inactive"
}
```

### Database Error (500)
```json
{
  "error": "Database error message"
}
```

---

## Security Notes

- **PIN Storage**: IoT PINs are stored in plaintext in superadmin/admin tables
- **PIN Format**: Restricted to numbers, *, # (safe for keypad input)
- **Active Status**: Admins can be deactivated to prevent them from submitting
- **Account Isolation**: Each device is tied to a specific account, so data goes to the right owner
- **No Token Required**: Authentication is per-request using account_id + iot_pin

---

## Quick Setup Checklist

- [ ] Create superadmin/admin account with desired iot_pin
- [ ] Note their superadmin_id or admin_id
- [ ] Program IoT device with account_id and iot_pin
- [ ] (Optional) Create IoT device record via `/api/iot/devices` endpoint for tracking
- [ ] Test submission: `POST /api/sensors` with device credentials
- [ ] Verify reading appears in dashboard

---

## Troubleshooting

**Q: Device can't authenticate**
- Check account_id is correct (must be actual superadmin/admin ID, not custom string)
- Check iot_pin matches exactly
- Check account is active (superadmins always active, admins can be deactivated)

**Q: Sensor data saved but appears in wrong aquarium**
- Device should send aquarium_id in request, OR
- Admin should have an assigned aquarium, OR
- Use the `/api/sensors` endpoint which requires account + pin

**Q: PIN keeps getting rejected**
- Ensure PIN only contains numbers, *, # (no letters or special chars)
- Check PIN in database matches exactly (case-sensitive if any letters)

**Q: Different devices sharing same account**
- Multiple devices CAN use the same account_id + iot_pin
- Data will all be associated with that account
- If you want separate tracking, create separate accounts for each device

