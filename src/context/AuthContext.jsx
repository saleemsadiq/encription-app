import React, { createContext, useState, useEffect } from "react";
import {
  login as authLogin,
  register as authRegister,
  logout as authLogout,
} from "../services/auth";
import { apiFetch, setAccessToken, setRefreshToken } from "../services/api";
import { getPrivateKey } from "../services/keyStore";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const refreshToken = localStorage.getItem("refresh_token");
      const storedPrivateKey = await getPrivateKey();

      if (refreshToken && storedPrivateKey) {
        try {
          const refreshRes = await apiFetch("/auth/refresh", {
            method: "POST",
            body: JSON.stringify({ refresh_token: refreshToken }),
          });

          setAccessToken(refreshRes.access_token);
          // ✅ Load the refresh token back into memory so useTokenRefresh
          // and the WebSocket reconnect logic can use it
          setRefreshToken(refreshToken);

          const userProfile = await apiFetch("/auth/me");
          setUser(userProfile);
        } catch (error) {
          console.error("Session expired or invalid", error);
          localStorage.removeItem("refresh_token");
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (username, password) => {
    const userData = await authLogin(username, password);
    setUser(userData);
  };

  const register = async (username, displayName, password) => {
    const userData = await authRegister(username, displayName, password);
    setUser(userData);
  };

  const logout = async () => {
    await authLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
