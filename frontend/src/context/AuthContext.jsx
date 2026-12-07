import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  ROLES,
  readStoredSession,
  persistSession,
  registerParent as registerParentService,
  loginParent as loginParentService,
  loginAdmin as loginAdminService,
  fetchCurrentUser,
  updateProfileApi,
  logoutSession,
} from '../services/authService';

const AuthContext = createContext(null);

/**
 * Provides database-backed role-based authentication state across NutriGuard AI.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readStoredSession());
  const [verifying, setVerifying] = useState(() => Boolean(readStoredSession()?.token));

  useEffect(() => {
    const existing = readStoredSession();
    if (!existing?.token) {
      setVerifying(false);
      return;
    }

    let cancelled = false;
    fetchCurrentUser()
      .then((freshUser) => {
        if (cancelled) return;
        const updated = { ...existing, user: freshUser };
        persistSession(updated);
        setSession(updated);
      })
      .catch(() => {
        if (cancelled) return;
        persistSession(null);
        setSession(null);
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const registerParent = useCallback(async (payload) => {
    const nextSession = await registerParentService(payload);
    setSession(nextSession);
    return nextSession;
  }, []);

  const loginParent = useCallback(async (payload) => {
    const nextSession = await loginParentService(payload);
    setSession(nextSession);
    return nextSession;
  }, []);

  const loginAdmin = useCallback(async (payload) => {
    const nextSession = await loginAdminService(payload);
    setSession(nextSession);
    return nextSession;
  }, []);

  const logout = useCallback(async () => {
    await logoutSession();
    setSession(null);
  }, []);

  const updateCurrentUserProfile = useCallback(async (updates) => {
    const updatedUser = await updateProfileApi(updates);
    setSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        user: updatedUser,
      };
      persistSession(updated);
      return updated;
    });
    return updatedUser;
  }, []);

  const value = {
    session,
    user: session?.user || null,
    role: session?.user?.role || null,
    verifying,
    isAuthenticated: Boolean(session?.user),
    isAdmin: session?.user?.role === ROLES.ADMIN,
    isParent: session?.user?.role === ROLES.PARENT,
    registerParent,
    loginParent,
    loginAdmin,
    logout,
    updateCurrentUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
