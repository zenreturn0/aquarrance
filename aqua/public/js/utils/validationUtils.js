/**
 * Validation Utilities - Form and data validation helpers
 */

import { FILE_UPLOAD } from '../constants/config.js';

/**
 * Validate file for upload
 */
export const validateFile = (file) => {
  if (!file) {
    return { valid: false, error: 'No file selected' };
  }

  if (file.size > FILE_UPLOAD.MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size must be less than ${FILE_UPLOAD.MAX_SIZE_MB}MB`,
    };
  }

  if (!file.type.startsWith('image/')) {
    return { valid: false, error: 'Please select a valid image file' };
  }

  return { valid: true };
};

/**
 * Format date for display
 */
export const formatDate = (date, format = 'short') => {
  const d = new Date(date);
  
  if (format === 'full') {
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  if (format === 'medium') {
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
    });
  }

  // 'short'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Check if value is valid number
 */
export const isValidNumber = (value) => {
  return value !== null && value !== undefined && !Number.isNaN(parseFloat(value));
};

/**
 * Format number with thousand separators
 */
export const formatNumber = (num, decimals = 0) => {
  if (!isValidNumber(num)) return '—';
  return parseFloat(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Validate email
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Truncate string to max length
 */
export const truncate = (str, maxLength = 50) => {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
};

/**
 * Compare two values for changes
 */
export const hasChanged = (oldVal, newVal) => {
  // Handle null/undefined
  if ((oldVal == null && newVal == null)) return false;
  if ((oldVal == null) !== (newVal == null)) return true;
  
  // Handle objects/arrays
  if (typeof oldVal === 'object' && typeof newVal === 'object') {
    return JSON.stringify(oldVal) !== JSON.stringify(newVal);
  }
  
  // Handle primitives
  return oldVal !== newVal;
};
