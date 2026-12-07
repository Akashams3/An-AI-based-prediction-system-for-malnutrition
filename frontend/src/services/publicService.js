import apiClient, { extractApiError } from './apiClient';

export async function getHealthStatus() {
  try {
    const res = await apiClient.get('/api/health');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to check backend health.'));
  }
}

export async function getPublicConfig() {
  try {
    const res = await apiClient.get('/api/public/config');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load portal configuration.'));
  }
}

export async function getAiStatus() {
  try {
    const res = await apiClient.get('/api/ai/status');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to check AI integration status.'));
  }
}

export async function getDietGuidelines(params = {}) {
  try {
    const res = await apiClient.get('/api/diet-guidelines', { params });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load nutrition guidelines.'));
  }
}

export async function getSpecialists(params = {}) {
  try {
    const res = await apiClient.get('/api/specialists', { params });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load specialist directory.'));
  }
}

export async function getUserPreferences() {
  try {
    const res = await apiClient.get('/api/settings/preferences');
    return res.data.preferences;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load preferences.'));
  }
}

export async function updateUserPreferences(preferences) {
  try {
    const res = await apiClient.put('/api/settings/preferences', preferences);
    return res.data.preferences;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to save preferences.'));
  }
}
