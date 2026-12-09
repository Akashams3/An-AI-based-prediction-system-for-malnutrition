import apiClient, { AUTH_STORAGE_KEY, extractApiError } from './apiClient';

export const ROLES = {
  PARENT: 'parent',
  ADMIN: 'admin',
};

export function readStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session?.user?.role || !session?.token) return null;
    return session;
  } catch {
    return null;
  }
}

export function persistSession(session) {
  if (!session) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export async function registerParent({
  fullName,
  email,
  phone = '',
  password,
  stateName,
  districtName,
}) {
  try {
    const response = await apiClient.post('/api/auth/parent/register', {
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      state_name: stateName,
      district_name: districtName,
    });
    const session = {
      user: { ...response.data.user, role: ROLES.PARENT },
      token: response.data.access_token,
    };
    persistSession(session);
    return session;
  } catch (error) {
    throw new Error(extractApiError(error, 'Registration failed.'));
  }
}

export async function loginParent({ email, password }) {
  try {
    const response = await apiClient.post('/api/auth/parent/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    if (response.data?.user?.role !== ROLES.PARENT) {
      throw new Error('This portal is restricted to Parent / Guardian accounts.');
    }
    const session = {
      user: response.data.user,
      token: response.data.access_token,
    };
    persistSession(session);
    return session;
  } catch (error) {
    throw new Error(extractApiError(error, 'Invalid parent email or password.'));
  }
}

export async function loginAdmin({ email, password }) {
  try {
    const response = await apiClient.post('/api/auth/admin/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    if (response.data?.user?.role !== ROLES.ADMIN) {
      throw new Error('Access denied. Administrator privileges required.');
    }
    const session = {
      user: response.data.user,
      token: response.data.access_token,
    };
    persistSession(session);
    return session;
  } catch (error) {
    throw new Error(extractApiError(error, 'Invalid administrator credentials.'));
  }
}

export async function fetchCurrentUser() {
  try {
    const response = await apiClient.get('/api/auth/me');
    return response.data.user;
  } catch (error) {
    throw new Error(extractApiError(error, 'Session expired.'));
  }
}

export async function updateProfileApi(updates) {
  try {
    const response = await apiClient.patch('/api/auth/me', updates);
    return response.data.user;
  } catch (error) {
    throw new Error(extractApiError(error, 'Failed to update profile.'));
  }
}

export async function logoutSession() {
  try {
    const existing = readStoredSession();
    if (existing?.token) {
      await apiClient.post('/api/auth/logout');
    }
  } catch {
    // Always clear local session on logout
  } finally {
    persistSession(null);
  }
}
