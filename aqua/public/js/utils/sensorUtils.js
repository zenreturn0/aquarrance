/**
 * Sensor Utilities - Functions for sensor status calculations and validations
 */

import { 
  STATUS_TYPES, 
  FRESH_WATER_RANGES, 
  SALT_WATER_RANGES, 
  WATER_TYPES 
} from '../constants/config.js';

/**
 * Get the appropriate sensor ranges based on water type
 */
export const getSensorRanges = (waterType = WATER_TYPES.FRESH) => {
  return waterType === WATER_TYPES.SALT ? SALT_WATER_RANGES : FRESH_WATER_RANGES;
};

/**
 * Determine status (good/warning/critical) for a sensor reading
 */
export const getSensorStatus = (sensor, value, waterType = WATER_TYPES.FRESH) => {
  // No data means good status
  if (value === null || value === undefined || Number.isNaN(value)) {
    return STATUS_TYPES.GOOD;
  }

  const ranges = getSensorRanges(waterType);
  const sensorRange = ranges[sensor];

  if (!sensorRange) return STATUS_TYPES.GOOD;

  switch (sensor) {
    case 'pH': {
      const [goodMin, goodMax] = sensorRange.good;
      const [warningMin, warningMax] = sensorRange.warning;
      if (value >= goodMin && value <= goodMax) return STATUS_TYPES.GOOD;
      if (value >= warningMin && value <= warningMax) return STATUS_TYPES.WARNING;
      return STATUS_TYPES.CRITICAL;
    }

    case 'ammonia': {
      const goodThreshold = sensorRange.good;
      const warningThreshold = sensorRange.warning;
      if (value <= goodThreshold) return STATUS_TYPES.GOOD;
      if (value <= warningThreshold) return STATUS_TYPES.WARNING;
      return STATUS_TYPES.CRITICAL;
    }

    case 'turbidity': {
      const goodThreshold = Array.isArray(sensorRange.good) ? sensorRange.good[1] : sensorRange.good;
      const warningThreshold = sensorRange.warning;
      if (value <= goodThreshold) return STATUS_TYPES.GOOD;
      if (value <= warningThreshold) return STATUS_TYPES.WARNING;
      return STATUS_TYPES.CRITICAL;
    }

    case 'temperature': {
      const [goodMin, goodMax] = sensorRange.good;
      const [warningMin, warningMax] = sensorRange.warning;
      if (value >= goodMin && value <= goodMax) return STATUS_TYPES.GOOD;
      if (value >= warningMin && value <= warningMax) return STATUS_TYPES.WARNING;
      return STATUS_TYPES.CRITICAL;
    }

    case 'TDS': {
      const [goodMin, goodMax] = sensorRange.good;
      const [warningMin, warningMax] = sensorRange.warning;
      if (value >= goodMin && value <= goodMax) return STATUS_TYPES.GOOD;
      if (value >= warningMin && value <= warningMax) return STATUS_TYPES.WARNING;
      return STATUS_TYPES.CRITICAL;
    }

    default:
      return STATUS_TYPES.GOOD;
  }
};

/**
 * Get normal range display string for a sensor
 */
export const getSensorNormalRange = (sensor, waterType = WATER_TYPES.FRESH) => {
  const ranges = getSensorRanges(waterType);
  const sensorRange = ranges[sensor];

  if (!sensorRange) return 'N/A';

  switch (sensor) {
    case 'pH':
      return `${sensorRange.good[0]} - ${sensorRange.good[1]}`;
    case 'ammonia':
      return `≤ ${sensorRange.good} mg/L`;
    case 'turbidity':
      return Array.isArray(sensorRange.good) 
        ? `${sensorRange.good[0]}-${sensorRange.good[1]} NTU`
        : `0-${sensorRange.good} NTU`;
    case 'temperature':
      return `${sensorRange.good[0]} - ${sensorRange.good[1]}°c`;
    case 'TDS':
      return `${sensorRange.good[0].toLocaleString()} - ${sensorRange.good[1].toLocaleString()} ppm`;
    default:
      return 'N/A';
  }
};

/**
 * Check if a sensor value is within critical range
 */
export const isCritical = (sensor, value, waterType = WATER_TYPES.FRESH) => {
  return getSensorStatus(sensor, value, waterType) === STATUS_TYPES.CRITICAL;
};

/**
 * Check if a sensor value is in warning range
 */
export const isWarning = (sensor, value, waterType = WATER_TYPES.FRESH) => {
  const status = getSensorStatus(sensor, value, waterType);
  return status === STATUS_TYPES.WARNING || status === STATUS_TYPES.CRITICAL;
};
