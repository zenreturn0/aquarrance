/**
 * API Service Layer - Centralized API call management
 */

import { API_ENDPOINTS } from '../constants/config.js';

/**
 * Fetch aquariums
 */
export const fetchAquariums = async (includeInactive = true, user = null) => {
  try {
    const params = new URLSearchParams({ includeInactive });
    if (user && user.id) {
      params.append('userId', user.id);
      params.append('userRole', user.role || 'admin');
    }
    const response = await fetch(`${API_ENDPOINTS.AQUARIUMS}?${params}`);
    const data = await response.json();
    return { ok: data.ok, aquariums: data.aquariums || [] };
  } catch (err) {
    console.error('Error fetching aquariums:', err);
    return { ok: false, aquariums: [], error: err.message };
  }
};

/**
 * Fetch latest sensor data for an aquarium
 */
export const fetchLatestSensorData = async (aquariumId, user = null) => {
  try {
    const params = new URLSearchParams({ 
      aquarium_id: encodeURIComponent(aquariumId)
    });
    // ⚠️ REQUIRED: Pass user context to prevent data leakage
    if (user && user.id) {
      params.append('userId', user.id);
      params.append('userRole', user.role || 'admin');
    }
    const response = await fetch(
      `${API_ENDPOINTS.SENSORS.LATEST}?${params}`
    );
    const data = await response.json();
    if (data.ok) {
      return {
        ok: true,
        sensors: {
          pH: data.sensors?.pH ?? null,
          TDS: data.sensors?.TDS ?? null,
          ammonia: data.sensors?.ammonia ?? null,
          turbidity: data.sensors?.turbidity ?? null,
          temperature: data.sensors?.temperature ?? null,
        },
        updatedAt: data.updated_at || null,
      };
    }
    return { ok: false, sensors: {}, error: data.error };
  } catch (err) {
    console.error('Error fetching sensor data:', err);
    return { ok: false, sensors: {}, error: err.message };
  }
};

/**
 * Fetch maintenance tasks
 */
export const fetchMaintenanceTasks = async (user = null) => {
  try {
    const params = new URLSearchParams();
    // ⚠️ REQUIRED: Pass user context to prevent data leakage
    if (user && user.id && user.role) {
      params.append('userId', user.id);
      params.append('role', user.role);
    }
    const url = `${API_ENDPOINTS.MAINTENANCE.TASKS}?${params}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.ok) {
      return { ok: true, tasks: data.tasks || [] };
    }
    return { ok: false, tasks: [], error: data.error };
  } catch (err) {
    console.error('Error fetching maintenance tasks:', err);
    return { ok: false, tasks: [], error: err.message };
  }
};

/**
 * Filter tasks by aquarium
 */
export const filterTasksByAquarium = (tasks, aquariumId) => {
  return tasks
    .filter(t => !t.completed && (t.aquariumId === null || t.aquariumId === aquariumId))
    .sort((a, b) => new Date(a.nextDue) - new Date(b.nextDue));
};

/**
 * Fetch images for a maintenance task
 */
export const fetchTaskImages = async (taskId) => {
  try {
    const response = await fetch(API_ENDPOINTS.MAINTENANCE.TASK_IMAGES(taskId));
    const data = await response.json();
    if (data.ok) {
      return { ok: true, images: data.images || [] };
    }
    return { ok: false, images: [], error: data.error };
  } catch (err) {
    console.error('Error fetching task images:', err);
    return { ok: false, images: [], error: err.message };
  }
};

/**
 * Upload image for a task
 */
export const uploadTaskImage = async (taskId, file, userId) => {
  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('uploadedBy', userId);

    const response = await fetch(API_ENDPOINTS.MAINTENANCE.UPLOAD_IMAGE(taskId), {
      method: 'POST',
      body: formData,
    });
    const data = await response.json();
    return { ok: data.ok, error: data.error };
  } catch (err) {
    console.error('Error uploading task image:', err);
    return { ok: false, error: err.message };
  }
};

/**
 * Delete image from a task
 */
export const deleteTaskImage = async (taskId, imageId, userId, role) => {
  try {
    const response = await fetch(API_ENDPOINTS.MAINTENANCE.DELETE_IMAGE(taskId, imageId), {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    });
    const data = await response.json();
    return { ok: data.ok, error: data.error };
  } catch (err) {
    console.error('Error deleting task image:', err);
    return { ok: false, error: err.message };
  }
};

/**
 * Fetch chatbot messages
 */
export const fetchChatbotMessages = async (userId, role) => {
  try {
    const params = new URLSearchParams({
      userId: encodeURIComponent(userId),
      role: encodeURIComponent(role),
    });
    const response = await fetch(`${API_ENDPOINTS.CHATBOT.MESSAGES}?${params}`);
    const data = await response.json();
    if (data.ok && Array.isArray(data.messages)) {
      return {
        ok: true,
        messages: data.messages.map(msg => ({
          type: msg.type,
          content: msg.content,
          link: msg.link || null,
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          ...(msg.showOptions !== undefined && { showOptions: msg.showOptions }),
        })),
      };
    }
    return { ok: false, messages: [], error: data.error };
  } catch (err) {
    console.error('Error fetching chatbot messages:', err);
    return { ok: false, messages: [], error: err.message };
  }
};

/**
 * Send chatbot message
 */
export const sendChatbotMessage = async (userId, role, type, content, link = null) => {
  try {
    const response = await fetch(API_ENDPOINTS.CHATBOT.MESSAGES, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        role,
        type,
        content,
        link,
      }),
    });
    const data = await response.json();
    return { ok: data.ok, error: data.error };
  } catch (err) {
    console.error('Error sending chatbot message:', err);
    return { ok: false, error: err.message };
  }
};

/**
 * Query AI for response
 */
export const queryAI = async (prompt) => {
  try {
    const response = await fetch('/api/ai/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const data = await response.json();
    return { ok: data.ok, response: data.response, error: data.error };
  } catch (err) {
    console.error('Error querying AI:', err);
    return { ok: false, response: null, error: err.message };
  }
};
