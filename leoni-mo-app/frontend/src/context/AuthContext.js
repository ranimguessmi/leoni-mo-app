import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    // ❌ ken ma fama ch token → wa9ef
    if (!token) {
      setLoading(false);
      return;
    }

    // ✅ verify token
    authAPI.me()
      .then(res => {
        const userData = res.data.user;
        setUser(userData);
        localStorage.setItem('user', JSON.stringify(userData));
      })
      .catch((err) => {
        console.log("ME ERROR:", err);

        // ⚠️ tnahi token ken ken 401 (token ghalet)
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      })
      .finally(() => {
        setLoading(false);
      });

  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login(email, password);

    const { token, user } = res.data;

    // ✅ store
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    setUser(user);

    return user; // ⚠️ IMPORTANT
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);