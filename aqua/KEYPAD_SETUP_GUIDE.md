# 4x4 Keypad IoT Device Setup Guide

## Quick Start for Keypad Devices

### Hardware Setup
Your 4x4 keypad has:
- **4 rows x 4 columns = 16 keys**
- **Keys**: 1-9, 0, *, #, and other symbols
- **Connection**: GPIO pins to microcontroller (Arduino, ESP32, Raspberry Pi)

### Keypad Layout
```
┌─────┬─────┬─────┬─────┐
│  1  │  2  │  3  │  *  │
├─────┼─────┼─────┼─────┤
│  4  │  5  │  6  │  #  │
├─────┼─────┼─────┼─────┤
│  7  │  8  │  9  │  [  │
├─────┼─────┼─────┼─────┤
│  *  │  0  │  #  │  ]  │
└─────┴─────┴─────┴─────┘

* = Special key (often used for "submit" or "back")
# = Special key (often used for "clear" or "enter")
```

---

## Keypad Input Flow

### 1. Device Initialization
- Store `account_id` and `password` (hardcoded or pre-configured)
- Connect to WiFi
- Ready to submit sensor data

### 2. User Inputs Sensor Reading

User enters: `25.5` (for temperature)

```
Keypad display on LCD:
┌──────────────────┐
│ TEMP: ___        │
│ Enter value:     │
│ 25.5             │
│ Press # to send  │
└──────────────────┘
```

### 3. Send to Server

When user presses `#` (send):

```json
POST http://server:3001/api/sensors
{
  "account_id": "001",
  "password": "1234#",
  "sensor": "temperature",
  "value": 25.5
}
```

Server responds:
```json
{
  "message": "Sensor data saved successfully",
  "insertId": 123,
  "aquarium_id": 5,
  "sensor": "temperature",
  "value": 25.5
}
```

---

## Code Examples for Keypad

### Arduino with 4x4 Keypad

```cpp
#include <Keypad.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// WiFi credentials
const char* WIFI_SSID = "YourWiFi";
const char* WIFI_PASSWORD = "password";

// Server info
const char* API_URL = "http://192.168.1.100:3001/api/sensors";
const char* ACCOUNT_ID = "001";
const char* PASSWORD = "1234#";

// Keypad setup
const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', '*'},
  {'4', '5', '6', '#'},
  {'7', '8', '9', '['},
  {'*', '0', '#', ']'}
};

byte rowPins[ROWS] = {9, 8, 7, 6};      // GPIO pins for rows
byte colPins[COLS] = {5, 4, 3, 2};      // GPIO pins for columns

Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// LCD 16x2 display (I2C address 0x27)
LiquidCrystal_I2C lcd(0x27, 16, 2);

String inputValue = "";
float sensorValue = 0;

void setup() {
  Serial.begin(115200);
  
  // Initialize LCD
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Aquarrance IoT");
  lcd.setCursor(0, 1);
  lcd.print("Connecting WiFi...");
  
  // Connect to WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi: CONNECTED");
    delay(2000);
  } else {
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi: FAILED");
    delay(2000);
  }
  
  showMenu();
}

void loop() {
  char key = keypad.getKey();
  
  if (key) {
    handleKeyPress(key);
  }
}

void handleKeyPress(char key) {
  if (key >= '0' && key <= '9') {
    // Numeric input
    if (inputValue.length() < 6) {  // Max 6 chars
      inputValue += key;
      updateDisplay();
    }
  }
  else if (key == '.') {
    // Decimal point
    if (inputValue.indexOf('.') == -1 && inputValue.length() > 0) {
      inputValue += key;
      updateDisplay();
    }
  }
  else if (key == '*') {
    // Clear
    inputValue = "";
    updateDisplay();
  }
  else if (key == '#') {
    // Submit
    submitSensorData();
  }
  else if (key == '[') {
    // Backspace
    if (inputValue.length() > 0) {
      inputValue.remove(inputValue.length() - 1);
      updateDisplay();
    }
  }
}

void updateDisplay() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Value: ");
  lcd.print(inputValue);
  
  lcd.setCursor(0, 1);
  lcd.print("# Send  * Clear");
}

void submitSensorData() {
  if (inputValue.length() == 0) {
    showError("No value entered");
    return;
  }
  
  sensorValue = inputValue.toFloat();
  
  if (WiFi.status() != WL_CONNECTED) {
    showError("WiFi disconnected");
    return;
  }
  
  // Show sending message
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Sending...");
  lcd.setCursor(0, 1);
  lcd.print("Value: " + String(sensorValue));
  
  // Create JSON payload
  String payload = "{";
  payload += "\"account_id\":\"" + String(ACCOUNT_ID) + "\",";
  payload += "\"password\":\"" + String(PASSWORD) + "\",";
  payload += "\"sensor\":\"temperature\",";
  payload += "\"value\":" + String(sensorValue);
  payload += "}";
  
  // Send to server
  HTTPClient http;
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");
  
  int httpResponseCode = http.POST(payload);
  
  if (httpResponseCode == 201) {
    String response = http.getString();
    showSuccess("Data saved!");
    Serial.println("Response: " + response);
  } else {
    showError("Send failed: " + String(httpResponseCode));
    Serial.println("Error: " + String(httpResponseCode));
  }
  
  http.end();
  inputValue = "";
}

void showSuccess(String msg) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("SUCCESS!");
  lcd.setCursor(0, 1);
  lcd.print(msg);
  delay(2000);
  showMenu();
}

void showError(String msg) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("ERROR!");
  lcd.setCursor(0, 1);
  lcd.print(msg);
  delay(2000);
  showMenu();
}

void showMenu() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("TEMP SENSOR");
  lcd.setCursor(0, 1);
  lcd.print("Enter value:");
  inputValue = "";
}
```

---

### Raspberry Pi with Python

```python
import RPi.GPIO as GPIO
from keypad import Keypad
import requests
import time
import json
from datetime import datetime
import Adafruit_CharLCD as LCD

# LCD Setup (16x2 display on I2C)
lcd = LCD.Adafruit_CharLCD(addr=0x27, cols=16, rows=2)

# Server config
API_URL = "http://localhost:3001/api/sensors"
ACCOUNT_ID = "001"
PASSWORD = "1234#"

# Keypad GPIO setup
ROW_PINS = [17, 27, 22, 23]
COL_PINS = [24, 25, 26, 16]

# Keypad layout
KEYS = [
    ['1', '2', '3', '*'],
    ['4', '5', '6', '#'],
    ['7', '8', '9', '['],
    ['*', '0', '#', ']']
]

keypad = Keypad(KEYS, ROW_PINS, COL_PINS)

input_value = ""

def display_message(line1, line2=""):
    """Update LCD display"""
    lcd.clear()
    lcd.message(f"{line1}\n{line2}")

def handle_key_press(key):
    """Process keypad input"""
    global input_value
    
    if key.isdigit():  # 0-9
        if len(input_value) < 6:
            input_value += key
            display_value()
    
    elif key == '.':  # Decimal point
        if '.' not in input_value and len(input_value) > 0:
            input_value += key
            display_value()
    
    elif key == '*':  # Clear
        input_value = ""
        display_value()
    
    elif key == '#':  # Submit
        submit_sensor_data()
    
    elif key == '[':  # Backspace
        if input_value:
            input_value = input_value[:-1]
            display_value()

def display_value():
    """Show current input on LCD"""
    display_message("Value:", input_value)

def submit_sensor_data():
    """Send sensor data to server"""
    global input_value
    
    if not input_value:
        show_error("No value entered")
        return
    
    try:
        sensor_value = float(input_value)
    except ValueError:
        show_error("Invalid number")
        return
    
    display_message("Sending...", f"Value: {sensor_value}")
    
    payload = {
        "account_id": ACCOUNT_ID,
        "password": PASSWORD,
        "sensor": "temperature",
        "value": sensor_value
    }
    
    try:
        response = requests.post(
            API_URL,
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=5
        )
        
        if response.status_code == 201:
            show_success("Data saved!")
            print(f"[{datetime.now()}] Sensor submitted: {sensor_value}")
        else:
            show_error(f"Error {response.status_code}")
            print(f"Server error: {response.text}")
    
    except requests.exceptions.RequestException as e:
        show_error("Connection failed")
        print(f"Connection error: {e}")
    
    input_value = ""
    show_menu()

def show_success(message):
    """Show success message"""
    display_message("SUCCESS!", message)
    time.sleep(2)
    show_menu()

def show_error(message):
    """Show error message"""
    display_message("ERROR!", message)
    time.sleep(2)
    show_menu()

def show_menu():
    """Display main menu"""
    display_message("TEMP SENSOR", "Enter value:")

def main():
    """Main program loop"""
    try:
        display_message("Aquarrance IoT", "Starting...")
        time.sleep(1)
        show_menu()
        
        while True:
            key = keypad.read_key()
            if key:
                print(f"Key pressed: {key}")
                handle_key_press(key)
            time.sleep(0.05)  # Debounce delay
    
    except KeyboardInterrupt:
        print("Program interrupted")
    
    finally:
        GPIO.cleanup()
        lcd.clear()
        print("Cleanup complete")

if __name__ == "__main__":
    main()
```

---

## Keypad Operations Reference

| Key | Function |
|-----|----------|
| **0-9** | Enter numeric values |
| **. (dot)** | Add decimal point (25.5°C) |
| **\*** | Clear current input |
| **#** | Submit/Send sensor data |
| **[** | Backspace (delete last character) |
| **]** | Menu option (optional) |

---

## Configuration Setup

### Setting Account ID and Password

**Option 1: Hardcoded in Firmware**
```cpp
const char* ACCOUNT_ID = "001";
const char* PASSWORD = "1234#";
```

**Option 2: Stored in EEPROM (non-volatile memory)**
```cpp
#include <EEPROM.h>

void storeCredentials(String accountId, String password) {
  EEPROM.writeString(0, accountId);     // Address 0
  EEPROM.writeString(20, password);     // Address 20
  EEPROM.commit();
}

void loadCredentials() {
  String accountId = EEPROM.readString(0);
  String password = EEPROM.readString(20);
  // Use credentials...
}
```

**Option 3: Setup via WiFi Configuration Portal**
- On first boot, device creates WiFi AP
- User connects and enters credentials via web interface
- Credentials saved to EEPROM

---

## LCD Display Examples

### Login Status
```
┌──────────────────┐
│ Aquarrance IoT   │
│ WiFi: CONNECTED  │
└──────────────────┘
```

### Ready for Input
```
┌──────────────────┐
│ TEMP SENSOR      │
│ Enter value:     │
└──────────────────┘
```

### During Entry
```
┌──────────────────┐
│ Value: 25.5      │
│ # Send  * Clear  │
└──────────────────┘
```

### Sending
```
┌──────────────────┐
│ Sending...       │
│ Value: 25.5      │
└──────────────────┘
```

### Success
```
┌──────────────────┐
│ SUCCESS!         │
│ Data saved!      │
└──────────────────┘
```

### Error
```
┌──────────────────┐
│ ERROR!           │
│ WiFi: FAILED     │
└──────────────────┘
```

---

## Network Configuration

### WiFi Settings
- **SSID**: Your WiFi network name
- **Password**: Your WiFi password
- **Server IP**: `192.168.1.100` (or your server IP)
- **Server Port**: `3001` (default)

### Example WiFi URL
```
http://192.168.1.100:3001/api/sensors
```

---

## Troubleshooting Keypad

### Keys Not Responding
1. Check GPIO pin connections
2. Verify row/column pin mapping in code
3. Test with keypad serial monitor output

### WiFi Connection Fails
1. Verify SSID and password
2. Check WiFi signal strength
3. Ensure router is within range

### LCD Display Issues
1. Check I2C address (usually 0x27)
2. Verify SDA/SCL connections
3. Test with `i2cdetect` command

### Sensor Data Not Sent
1. Verify account_id and password are correct
2. Check server is running on correct port
3. Review server logs for errors
4. Ensure aquarium_id is valid and active

---

## Example Workflows

### Daily Reading Submission

```
1. Device boots → Connects to WiFi
2. LCD shows: "TEMP SENSOR - Enter value"
3. User presses: 2 5 . 5 #
4. Device sends: {"account_id":"001", "password":"1234#", "sensor":"temperature", "value":25.5}
5. Server saves reading to database
6. LCD shows: "SUCCESS! Data saved!"
7. Back to menu after 2 seconds
```

### Multiple Sensors

```
Device A: Monitors temperature (sensor "temp")
Device B: Monitors pH level (sensor "ph")
Device C: Monitors tank clarity (sensor "clarity")

All three devices can use different account_ids and send to same aquarium
Server stores all readings and associates them with correct aquarium_id
```

---

## Production Considerations

✅ **Before deploying:**
- [ ] Test WiFi connectivity in target location
- [ ] Verify server IP address and port
- [ ] Set up different account_id/password for each device
- [ ] Enable HTTPS in production (not HTTP)
- [ ] Add rate limiting on server for brute-force protection
- [ ] Set up monitoring/alerts for failed submissions
- [ ] Document all device IDs and locations
- [ ] Create backup of device credentials

---

## Support & Resources

- **Server Logs**: Check `node server.js` console output
- **Database**: Query `SELECT * FROM iot_devices;` to view all devices
- **API Docs**: See `IOT_INTEGRATION_GUIDE.md` for complete API reference

