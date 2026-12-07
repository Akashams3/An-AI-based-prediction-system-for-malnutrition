import apiClient, { extractApiError } from './apiClient';

export async function getParentDashboard() {
  try {
    const res = await apiClient.get('/api/parent/dashboard');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load parent dashboard.'));
  }
}

export async function getParentChildren(search = '') {
  try {
    const res = await apiClient.get('/api/parent/children', {
      params: search ? { search } : {},
    });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load your registered children.'));
  }
}

export async function registerParentChild(formData) {
  try {
    const res = await apiClient.post('/api/parent/children', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.child;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to register child.'));
  }
}

export async function getParentChildDetail(childId) {
  try {
    const res = await apiClient.get(`/api/parent/children/${encodeURIComponent(childId)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load child profile.'));
  }
}

export async function updateParentChild(childId, payload) {
  try {
    const res = await apiClient.put(`/api/parent/children/${encodeURIComponent(childId)}`, payload);
    return res.data.child;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update child record.'));
  }
}

export async function deleteParentChild(childId) {
  try {
    const res = await apiClient.delete(`/api/parent/children/${encodeURIComponent(childId)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to delete child record.'));
  }
}

export async function getParentAssessments(childId = '') {
  try {
    const res = await apiClient.get('/api/parent/assessments', {
      params: childId ? { child_id: childId } : {},
    });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load assessment history.'));
  }
}

export async function submitParentAssessment(payload) {
  try {
    const res = await apiClient.post('/api/parent/assessments', payload);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to submit assessment.'));
  }
}

export async function getParentGuidance(childId = '') {
  try {
    const res = await apiClient.get('/api/parent/guidance', {
      params: childId ? { child_id: childId } : {},
    });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load nutrition and risk guidance.'));
  }
}

export async function getParentReferrals() {
  try {
    const res = await apiClient.get('/api/parent/referrals');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load specialist care information.'));
  }
}
