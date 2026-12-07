import apiClient, { extractApiError } from './apiClient';

export async function getAdminDashboard() {
  try {
    const res = await apiClient.get('/api/admin/dashboard');
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load dashboard data.'));
  }
}

export async function getAdminChildren(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/children', { params });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load children records.'));
  }
}

export async function createAdminChild(formData) {
  try {
    const res = await apiClient.post('/api/admin/children', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.child;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to register child.'));
  }
}

export async function getAdminChildDetail(childId) {
  try {
    const res = await apiClient.get(`/api/admin/children/${encodeURIComponent(childId)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load child profile.'));
  }
}

export async function updateAdminChild(childId, payload) {
  try {
    const res = await apiClient.put(`/api/admin/children/${encodeURIComponent(childId)}`, payload);
    return res.data.child;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update child record.'));
  }
}

export async function deleteAdminChild(childId) {
  try {
    const res = await apiClient.delete(`/api/admin/children/${encodeURIComponent(childId)}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to delete child record.'));
  }
}

export async function getAdminAssessments(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/assessments', { params });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load assessments.'));
  }
}

export async function createAdminAssessment(payload) {
  try {
    const res = await apiClient.post('/api/admin/assessments', payload);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to submit assessment.'));
  }
}

export async function getAdminPredictions(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/predictions', { params });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load risk predictions.'));
  }
}

export async function getAdminAlerts(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/alerts', { params });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load early warning alerts.'));
  }
}

export async function createAdminAlert(payload) {
  try {
    const res = await apiClient.post('/api/admin/alerts', payload);
    return res.data.alert;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to create alert.'));
  }
}

export async function reviewAdminAlert(alertId, payload) {
  try {
    const res = await apiClient.patch(`/api/admin/alerts/${encodeURIComponent(alertId)}/review`, payload);
    return res.data.alert;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update alert status.'));
  }
}

export async function createDietGuideline(payload) {
  try {
    const res = await apiClient.post('/api/admin/diet-guidelines', payload);
    return res.data.guideline;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to create nutrition guideline.'));
  }
}

export async function updateDietGuideline(id, payload) {
  try {
    const res = await apiClient.put(`/api/admin/diet-guidelines/${id}`, payload);
    return res.data.guideline;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update nutrition guideline.'));
  }
}

export async function deleteDietGuideline(id) {
  try {
    const res = await apiClient.delete(`/api/admin/diet-guidelines/${id}`);
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to delete nutrition guideline.'));
  }
}

export async function getAdminDietPlans(childId = '') {
  try {
    const res = await apiClient.get('/api/admin/diet-plans', {
      params: childId ? { child_id: childId } : {},
    });
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load diet plans.'));
  }
}

export async function createAdminDietPlan(payload) {
  try {
    const res = await apiClient.post('/api/admin/diet-plans', payload);
    return res.data.dietPlan;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to create child diet plan.'));
  }
}

export async function createSpecialist(payload) {
  try {
    const res = await apiClient.post('/api/admin/specialists', payload);
    return res.data.specialist;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to add specialist.'));
  }
}

export async function getAdminReferrals() {
  try {
    const res = await apiClient.get('/api/admin/referrals');
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load referrals.'));
  }
}

export async function createAdminReferral(payload) {
  try {
    const res = await apiClient.post('/api/admin/referrals', payload);
    return res.data.referral;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to create referral.'));
  }
}

export async function updateAdminReferralStatus(referralCode, status) {
  try {
    const res = await apiClient.patch(`/api/admin/referrals/${encodeURIComponent(referralCode)}`, { status });
    return res.data.referral;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update referral status.'));
  }
}

export async function getReportSummary(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/reports/summary', { params });
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load report summary.'));
  }
}

export async function getSavedReports() {
  try {
    const res = await apiClient.get('/api/admin/reports');
    return res.data.items || [];
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load saved reports.'));
  }
}

export async function saveGeneratedReport(payload) {
  try {
    const res = await apiClient.post('/api/admin/reports', payload);
    return res.data.report;
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to save report snapshot.'));
  }
}

export async function downloadReportCsv(params = {}) {
  try {
    const res = await apiClient.get('/api/admin/reports/export', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nutriguard-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to export CSV report.'));
  }
}
