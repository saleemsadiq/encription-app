import { useEffect } from "react";
import { useAuth } from "./useAuth";
import { refreshAccessToken } from "../services/api";

export function useTokenRefresh() {
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Refresh 2 minutes before the 15-min expiry = every 13 minutes
    const INTERVAL = 13 * 60 * 1000;

    const interval = setInterval(async () => {
      try {
        await refreshAccessToken();
        console.log("🔑 Access token silently refreshed");
      } catch {
        // Refresh token is dead — force logout
        logout();
      }
    }, INTERVAL);

    return () => clearInterval(interval);
  }, [user, logout]);
}
