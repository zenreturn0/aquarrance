/**
 * Application Configuration & Constants
 * Centralized place for all magic strings and configuration values
 */

// API Endpoints
export const API_ENDPOINTS = {
  AQUARIUMS: '/api/aquariums',
  SENSORS: {
    LATEST: '/api/sensors/latest',
  },
  MAINTENANCE: {
    TASKS: '/api/maintenance/tasks',
    TASK_IMAGES: (taskId) => `/api/maintenance/tasks/${taskId}/images`,
    UPLOAD_IMAGE: (taskId) => `/api/maintenance/tasks/${taskId}/upload-image`,
    DELETE_IMAGE: (taskId, imageId) => `/api/maintenance/tasks/${taskId}/images/${imageId}`,
  },
  CHATBOT: {
    MESSAGES: '/api/chatbot/messages',
  },
  AUTH: '/api/auth',
};

// Status Types
export const STATUS_TYPES = {
  GOOD: 'good',
  WARNING: 'warning',
  CRITICAL: 'critical',
};

// Water Types
export const WATER_TYPES = {
  FRESH: 'Fresh Water',
  SALT: 'Salt Water',
};

// Sensor Ranges - Fresh Water
export const FRESH_WATER_RANGES = {
  pH: { good: [6.5, 7.5], warning: [6.0, 8.0] },
  ammonia: { good: 0, warning: 0.05 },
  turbidity: { good: 5, warning: 10 },
  temperature: { good: [22, 28], warning: [20, 30] },
  TDS: { good: [50, 300], warning: [30, 500] },
};

// Sensor Ranges - Salt Water
export const SALT_WATER_RANGES = {
  pH: { good: [8.0, 8.4], warning: [7.5, 8.6] },
  ammonia: { good: 0, warning: 0.2 },
  turbidity: { good: [0, 1], warning: [1, 5] },
  temperature: { good: [24, 28], warning: [22, 30] },
  TDS: { good: [30000, 40000], warning: [25000, 45000] },
};

// Gauge Ranges (for visualization)
export const GAUGE_RANGES = {
  pH: { min: 0, max: 14 },
  ammonia: {
    [WATER_TYPES.FRESH]: { min: 0, max: 50 },
    [WATER_TYPES.SALT]: { min: 0, max: 1 },
  },
  turbidity: { min: 0, max: 50 },
  temperature: { min: 0, max: 40 },
  TDS: {
    [WATER_TYPES.FRESH]: { min: 0, max: 5000 },
    [WATER_TYPES.SALT]: { min: 0, max: 50000 },
  },
};

// Polling Intervals (ms)
export const POLLING_INTERVALS = {
  AQUARIUMS: 5000,
  SENSORS: 3000,
  TASKS: 30000,
};

// Local Storage Keys
export const STORAGE_KEYS = {
  USER: 'user',
  DARK_MODE: 'darkMode',
  CHATBOT_MESSAGES_PREFIX: 'chatbot_messages_',
  NOTIFICATIONS_PREFIX: 'notifications_',
};

// Default Notifications
export const DEFAULT_NOTIFICATIONS = {
  sensorAlerts: true,
  equipmentStatus: true,
  maintenanceReminders: true,
  emailNotifications: true,
};

// File Upload
export const FILE_UPLOAD = {
  MAX_SIZE_MB: 5,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
};

// Sensor Display Config
export const SENSOR_CONFIG = {
  pH: {
    title: 'pH',
    unit: '',
    displayValue: (val) => val !== null && val !== undefined ? ` ${val}` : '—',
  },
  ammonia: {
    title: 'Ammonia',
    unit: 'mg/L',
    displayValue: (val) => val !== null && val !== undefined ? ` ${val} mg/L` : '—',
  },
  turbidity: {
    title: 'Turbidity',
    unit: 'NTU',
    displayValue: (val) => val !== null && val !== undefined ? ` ${val} NTU` : '—',
  },
  temperature: {
    title: 'Temperature',
    unit: '°c',
    displayValue: (val) => val !== null && val !== undefined ? ` ${val}°c` : '—',
  },
  TDS: {
    title: 'TDS',
    unit: 'ppm',
    displayValue: (val) => val !== null && val !== undefined ? ` ${val} ppm` : '—',
  },
};

// Theme Colors
export const THEME_COLORS = {
  good: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
};

// Routes
export const ROUTES = {
  LOGIN: 'login',
  DASHBOARD: 'dashboard',
  ANALYTICS: 'analytics',
  AQUARIUMS: 'aquariums',
  MAINTENANCE: 'maintenance',
  HISTORY: 'history',
  AUDIT_TRAIL: 'audit-trail',
  USER_MANAGEMENT: 'user-management',
  EMPLOYEE: 'employee',
  SETTINGS: 'settings',
  PREFERENCES: 'preferences',
  EDIT_PROFILE: 'edit-profile',
};
