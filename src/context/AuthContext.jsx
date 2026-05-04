import React, { createContext, useState, useEffect } from "react";
import {
  login as authLogin,
  register as authRegister,
  logout as authLogout,
} from "../services/auth";
import { apiFetch, setAccessToken } from "../services/api";
import { getPrivateKey } from "../services/keyStore";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Attempt to restore session on initial page load
    const initializeAuth = async () => {
      const refreshToken = localStorage.getItem("refresh_token");
      const storedPrivateKey = await getPrivateKey();

      if (refreshToken && storedPrivateKey) {
        try {
          // Get a fresh access token using the refresh token
          const refreshRes = await apiFetch("/auth/refresh", {
            method: "POST",
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          setAccessToken(refreshRes.access_token);

          // Fetch the user profile data
          const userProfile = await apiFetch("/auth/me");
          setUser(userProfile);
        } catch (error) {
          console.error("Session expired or invalid", error);
          // If the refresh token is dead, clear the local storage
          localStorage.removeItem("refresh_token");
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Wrap the service functions to also update React state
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
