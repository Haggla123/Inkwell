import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('inkwell_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('inkwell_token');
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then(res => setUser(res.data.user))
      .catch(() => { localStorage.removeItem('inkwell_token'); localStorage.removeItem('inkwell_user'); })
      .finally(() => setLoading(false));
  }, []);

  const login = ({ token, user }) => {
    localStorage.setItem('inkwell_token', token);
    localStorage.setItem('inkwell_user', JSON.stringify(user));
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('inkwell_token');
    localStorage.removeItem('inkwell_user');
    setUser(null);
  };

  const updateUser = (data) => {
    const updated = { ...user, ...data };
    localStorage.setItem('inkwell_user', JSON.stringify(updated));
    setUser(updated);
  };

  const isAdmin = user?.role === 'admin';
  const isWriter = user?.role === 'writer' || user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, isAdmin, isWriter }}>
      {children}
    </AuthContext.Provider>
  );
}
