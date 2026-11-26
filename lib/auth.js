'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { login as apiLogin, logout as apiLogout, refreshSession, setSignedOutHandler, setRoleLostHandler, request } from './api';

const AuthContext = createContext(null);
const STAFF = ['REVIEWER', 'ADMIN'];

export function AuthProvider({ children }) {
  // undefined = still checking, null = signed out, object = signed in
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    setSignedOutHandler(() => setUser(null));
    // After a 403: null = no longer staff (sign out); otherwise keep the same object
    // unless the role changed, so an expected 403 can't cause a re-render loop.
    setRoleLostHandler((u) => setUser((prev) => (!u ? null : prev?.role === u.role ? prev : u)));
    let alive = true;
    refreshSession()
      .then(async () => {
        const me = await request('GET', '/auth/me');
        if (!alive) return;
        const u = me.data.user;
        setUser(STAFF.includes(u.role) ? u : null);
      })
      .catch(() => alive && setUser(null));
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (identifier, password) => {
    const data = await apiLogin(identifier, password);
    if (!STAFF.includes(data.user.role)) {
      await apiLogout();
      throw new Error('This account is not a MyVol staff account. Ask an admin to give you the Reviewer or Admin role.');
    }
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, signIn, signOut, isAdmin: user?.role === 'ADMIN', loading: user === undefined }),
    [user, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
