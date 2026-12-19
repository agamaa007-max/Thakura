import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);
const ACTIVE_ORG_KEY = 'thakura_active_org_id';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [activeOrgId, setActiveOrgId] = useState(() => localStorage.getItem(ACTIVE_ORG_KEY) || '');
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState(null);

  const loadAccountContext = useCallback(async (accessToken) => {
    if (!accessToken) {
      setProfile(null);
      setOrganizations([]);
      setBackendError(null);
      return;
    }
    try {
      const data = await apiRequest('/me', { token: accessToken });
      setProfile(data.profile || null);
      const orgs = data.organizations || [];
      setOrganizations(orgs);
      setBackendError(null);

      setActiveOrgId((prev) => {
        if (prev && orgs.some((o) => o.id === prev)) return prev;
        const firstId = orgs[0]?.id || '';
        if (firstId) localStorage.setItem(ACTIVE_ORG_KEY, firstId);
        return firstId;
      });
    } catch (err) {
      setBackendError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const nextSession = data?.session || null;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.access_token) {
        await loadAccountContext(nextSession.access_token);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);
      if (nextSession?.access_token) {
        await loadAccountContext(nextSession.access_token);
      } else {
        setProfile(null);
        setOrganizations([]);
        setActiveOrgId('');
        localStorage.removeItem(ACTIVE_ORG_KEY);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadAccountContext]);

  const selectOrganization = useCallback((orgId) => {
    setActiveOrgId(orgId);
    if (orgId) localStorage.setItem(ACTIVE_ORG_KEY, orgId);
    else localStorage.removeItem(ACTIVE_ORG_KEY);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (session?.access_token) {
      await loadAccountContext(session.access_token);
    }
  }, [session, loadAccountContext]);

  const activeOrg = useMemo(
    () => organizations.find((o) => o.id === activeOrgId) || organizations[0] || null,
    [organizations, activeOrgId]
  );

  const api = useCallback(
    (path, options = {}) =>
      apiRequest(path, {
        ...options,
        token: session?.access_token,
        organizationId: options.organizationId ?? activeOrg?.id,
      }),
    [session, activeOrg]
  );

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(ACTIVE_ORG_KEY);
  }, []);

  const role = activeOrg?.role_key || null;
  const can = useMemo(
    () => ({
      manageOrg: ['super_admin', 'owner', 'admin'].includes(role),
      approve: ['super_admin', 'owner', 'admin', 'finance_manager'].includes(role),
      writeFinance: ['super_admin', 'owner', 'admin', 'finance_manager', 'accountant'].includes(role),
      submitExpense: ['super_admin', 'owner', 'admin', 'finance_manager', 'accountant', 'employee'].includes(role),
    }),
    [role]
  );

  const value = {
    isSupabaseConfigured,
    session,
    user,
    profile,
    organizations,
    activeOrg,
    activeOrgId: activeOrg?.id || '',
    role,
    can,
    loading,
    backendError,
    selectOrganization,
    refreshAccount,
    signOut,
    api,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
