/**
 * INDEX - All Utilities, Hooks, and Services
 * ==========================================
 * 
 * USAGE:
 * Instead of: import { getSensorStatus } from './utils/sensorUtils.js';
 * You can use: import { getSensorStatus } from './index.js';
 * 
 * Or import everything:
 * import * as Utils from './index.js';
 * Utils.getSensorStatus(...)
 */

// ===== UTILITIES =====

// Sensor Utilities
export {
  getSensorRanges,
  getSensorStatus,
  getSensorNormalRange,
  isCritical,
  isWarning,
} from './utils/sensorUtils.js';

// Storage Utilities
export {
  saveUser,
  loadUser,
  clearUser,
  saveDarkMode,
  loadDarkMode,
  getNotificationKey,
  getChatbotKey,
  saveNotifications,
  loadNotifications,
  saveChatbotMessages,
  loadChatbotMessages,
  clearChatbotMessages,
} from './utils/storageUtils.js';

// Validation Utilities
export {
  validateFile,
  formatDate,
  isValidNumber,
  formatNumber,
  isValidEmail,
  truncate,
  hasChanged,
} from './utils/validationUtils.js';

// ===== HOOKS =====

// Auth Hooks
export {
  useAuth,
  useTheme,
  useNotifications,
  useChatbot,
} from './hooks/useAuth.js';

// Data Hooks
export {
  useSensors,
  useAquariums,
  useTasks,
} from './hooks/useSensors.js';

// ===== SERVICES =====

// API Service
export {
  fetchAquariums,
  fetchLatestSensorData,
  fetchMaintenanceTasks,
  filterTasksByAquarium,
  fetchTaskImages,
  uploadTaskImage,
  deleteTaskImage,
  fetchChatbotMessages,
  sendChatbotMessage,
  queryAI,
} from './services/apiService.js';

// ===== CONSTANTS =====

export {
  API_ENDPOINTS,
  STATUS_TYPES,
  WATER_TYPES,
  FRESH_WATER_RANGES,
  SALT_WATER_RANGES,
  GAUGE_RANGES,
  POLLING_INTERVALS,
  STORAGE_KEYS,
  DEFAULT_NOTIFICATIONS,
  FILE_UPLOAD,
  SENSOR_CONFIG,
  THEME_COLORS,
  ROUTES,
} from './constants/config.js';
