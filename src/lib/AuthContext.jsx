import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { supabase } from '@/api/supabaseClient';

const AuthContext = createContext();

// Versão Supabase: a sessão vem do Supabase Auth; não há mais "configurações públicas" do Base44.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appPublicSettings] = useState({ id: 'lito', public_settings: {} });

  const checkUserAuth = useCallback(async () => {
    try {
      setIsLoadingAuth(true);
      const u = await base44.auth.me();
      setUser(u); setIsAuthenticated(true); setAuthError(null);
    } catch (e) {
      setUser(null); setIsAuthenticated(false);
      if (e?.status && e.status !== 401) setAuthError({ type: 'auth_error', message: e.message });
    } finally { setIsLoadingAuth(false); setAuthChecked(true); }
  }, []);

  useEffect(() => {
    checkUserAuth();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { setUser(null); setIsAuthenticated(false); }
      else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') setTimeout(checkUserAuth, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [checkUserAuth]);

  const logout = (shouldRedirect = true) => {
    setUser(null); setIsAuthenticated(false);
    base44.auth.logout(shouldRedirect ? '/' : undefined);
  };
  const navigateToLogin = () => base44.auth.redirectToLogin(window.location.pathname + window.location.search);
  const checkAppState = checkUserAuth;

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoadingAuth, isLoadingPublicSettings, authError, appPublicSettings, authChecked, logout, navigateToLogin, checkUserAuth, checkAppState }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
