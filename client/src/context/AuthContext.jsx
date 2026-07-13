import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('pamet_user');
    const storedToken = localStorage.getItem('pamet_token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  async function login(email, password) {
    const { data } = await apiClient.post('/auth/login', { email, password });
    localStorage.setItem('pamet_token', data.token);
    localStorage.setItem('pamet_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  /**
   * Offline/mock sign-in used by the Admin portal while the backend is not
   * wired up yet. Mirrors `login()`'s side effects (persist token + user,
   * update state) but skips the network call. Swap the body for a real
   * `apiClient.post('/auth/login', ...)` when the admin auth endpoint exists.
   */
  function mockLogin(mockUser) {
    const resolved = {
      role: 'admin',
      fullName: 'Administrator',
      ...mockUser,
    };
    localStorage.setItem('pamet_token', `mock.${Date.now()}`);
    localStorage.setItem('pamet_user', JSON.stringify(resolved));
    setUser(resolved);
    return resolved;
  }

  function logout() {
    localStorage.removeItem('pamet_token');
    localStorage.removeItem('pamet_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, mockLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
