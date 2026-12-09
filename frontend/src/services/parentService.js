import apiClient, { extractApiError } from './apiClient';

export async function getCoordinatorDashboard() {
  try {
    const res = await apiClient.get('/api/parent/dashboard');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load coordinator dashboard.'));
  }
}

export async function getCoordinatorAssessments(params = {}) {
  try {
    const res = await apiClient.get('/api/parent/assessments', { params });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load group assessments.'));
  }
}

export async function getCoordinatorAssessmentDetail(code) {
  try {
    const res = await apiClient.get(`/api/parent/assessments/${encodeURIComponent(code)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load assessment detail.'));
  }
}

export async function predictGroupAssessment(payload) {
  try {
    const res = await apiClient.post('/api/parent/assessments/predict', payload);
    return res.data.assessment;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to run AI group prediction.'));
  }
}

export async function predictGroupCsv(formData) {
  try {
    const res = await apiClient.post('/api/parent/assessments/predict-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to process CSV predictions.'));
  }
}

export async function deleteCoordinatorAssessment(code) {
  try {
    const res = await apiClient.delete(`/api/parent/assessments/${encodeURIComponent(code)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to delete assessment.'));
  }
}

export async function getCoordinatorGuidance(assessmentId = '') {
  try {
    const res = await apiClient.get('/api/parent/guidance', {
      params: assessmentId ? { assessment_id: assessmentId } : {},
    });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load nutrition guidance.'));
  }
}

export async function getCoordinatorReferrals() {
  try {
    const res = await apiClient.get('/api/parent/referrals');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load specialist care information.'));
  }
}

export async function getCoordinatorNotifications() {
  try {
    const res = await apiClient.get('/api/parent/notifications');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load notifications and reports.'));
  }
}

export async function markNotificationReported(notificationCode, payload = {}) {
  try {
    const res = await apiClient.patch(
      `/api/parent/notifications/${encodeURIComponent(notificationCode)}/report`,
      payload
    );
    return res.data.notification;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to mark notification as reported.'));
  }
}

export async function updateCoordinatorAlertStatus(alertCode, status, notes = null) {
  try {
    const res = await apiClient.patch(
      `/api/parent/alerts/${encodeURIComponent(alertCode)}/status`,
      { status, notes }
    );
    return res.data.alert;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update alert status.'));
  }
}

export async function updateCoordinatorDietPlanStatus(planId, status, notes = null) {
  try {
    const res = await apiClient.patch(
      `/api/parent/diet-plans/${encodeURIComponent(planId)}/status`,
      { status, notes }
    );
    return res.data.dietPlan;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update diet plan status.'));
  }
}

export async function updateCoordinatorReferralStatus(referralCode, status, notes = null) {
  try {
    const res = await apiClient.patch(
      `/api/parent/referrals/${encodeURIComponent(referralCode)}/status`,
      { status, notes }
    );
    return res.data.referral;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update referral status.'));
  }
}

export async function updateCoordinatorNotificationStatus(notificationCode, status, notes = null) {
  try {
    const res = await apiClient.patch(
      `/api/parent/notifications/${encodeURIComponent(notificationCode)}/status`,
      { status, notes }
    );
    return res.data.notification;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update notification status.'));
  }
}
