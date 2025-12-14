// client/src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

const LOCAL_STORAGE_TOKEN_KEY = 'drivex_token';
const LOCAL_STORAGE_USER_KEY = 'drivex_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // โหลด token + user จาก localStorage ตอนเปิดเว็บ / รีเฟรช
  useEffect(() => {
    const savedToken = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    const savedUserRaw = localStorage.getItem(LOCAL_STORAGE_USER_KEY);

    if (savedToken && savedUserRaw) {
      try {
        const savedUser = JSON.parse(savedUserRaw);
        setToken(savedToken);
        setUser(savedUser);
      } catch (err) {
        console.error('Failed to parse saved user', err);
        localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
        localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
      }
    }

    setInitializing(false);
  }, []);

  // ใช้ตอน login สำเร็จ
  const login = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, jwtToken);
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(userData));
  };

  // logout
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
    localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
  };

  const value = {
    user,
    token,
    initializing,
    login,
    logout,
    isAdmin: user?.role === 'admin',
  };

  return (
    <AuthContext.Provider value={value}>
      {/* กันไม่ให้ layout render ก่อนอ่าน localStorage เสร็จ (ลดอาการกระพริบ) */}
      {!initializing && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
