/**
 * Storage Utilities - Functions for localStorage operations
 */

import { STORAGE_KEYS } from '../constants/config.js';

/**
 * Save user to localStorage
 */
export const saveUser = (user) => {
  if (!user) {
    localStorage.removeItem(STORAGE_KEYS.USER);
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  } catch (err) {
    console.error('Error saving user to storage:', err);
  }
};

/**
 * Load user from localStorage
 */
export const loadUser = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    return saved ? JSON.parse(saved) : null;
  } catch (err) {
    console.error('Error loading user from storage:', err);
    return null;
  }
};

/**
 * Clear user from localStorage
 */
export const clearUser = () => {
  localStorage.removeItem(STORAGE_KEYS.USER);
};

/**
 * Save dark mode preference
 */
export const saveDarkMode = (isDark) => {
  try {
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, JSON.stringify(isDark));
  } catch (err) {
    console.error('Error saving dark mode preference:', err);
  }
};

/**
 * Load dark mode preference
 */
export const loadDarkMode = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
    return saved ? JSON.parse(saved) : false;
  } catch (err) {
    console.error('Error loading dark mode preference:', err);
    return false;
  }
};

/**
 * Get notification storage key for a user
 */
export const getNotificationKey = (user) => {
  if (!user) return `${STORAGE_KEYS.NOTIFICATIONS_PREFIX}default`;
  return `${STORAGE_KEYS.NOTIFICATIONS_PREFIX}${user.role}_${user.id}`;
};

/**
 * Get chatbot message storage key for a user
 */
export const getChatbotKey = (user) => {
  if (!user) return `${STORAGE_KEYS.CHATBOT_MESSAGES_PREFIX}default`;
  return `${STORAGE_KEYS.CHATBOT_MESSAGES_PREFIX}${user.role}_${user.id}`;
};

/**
 * Save notifications to localStorage
 */
export const saveNotifications = (notifications, user) => {
  if (!user) return;
  const key = getNotificationKey(user);
  try {
    localStorage.setItem(key, JSON.stringify(notifications));
  } catch (err) {
    console.error('Error saving notifications:', err);
  }
};

/**
 * Load notifications from localStorage
 */
export const loadNotifications = (user) => {
  const key = getNotificationKey(user);
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : null;
  } catch (err) {
    console.error('Error loading notifications:', err);
    return null;
  }
};

/**
 * Save chatbot messages to localStorage
 */
export const saveChatbotMessages = (messages, user) => {
  if (!user) return;
  const key = getChatbotKey(user);
  try {
    localStorage.setItem(key, JSON.stringify(messages));
  } catch (err) {
    console.error('Error saving chatbot messages:', err);
  }
};

/**
 * Load chatbot messages from localStorage
 */
export const loadChatbotMessages = (user) => {
  const key = getChatbotKey(user);
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      return JSON.parse(saved).map(msg => ({
        ...msg,
        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      }));
    }
    return [];
  } catch (err) {
    console.error('Error loading chatbot messages:', err);
    return [];
  }
};

/**
 * Clear chatbot messages from localStorage
 */
export const clearChatbotMessages = (user) => {
  if (!user) return;
  const key = getChatbotKey(user);
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.error('Error clearing chatbot messages:', err);
  }
};
