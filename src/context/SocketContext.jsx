import React, { createContext, useEffect, useState } from "react";
import { wsService } from "../services/websocket";
import { useAuth } from "../hooks/useAuth";

export const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  useEffect(() => {
    if (!user) {
      // User logged out — disconnect cleanly
      wsService.disconnect();
      setIsConnected(false);
      setOnlineUsers(new Set());
      return;
    }

    // Connect once when user is available
    wsService.connect();

    const handleConnected = (status) => setIsConnected(status);
    const handleUserOnline = (data) =>
      setOnlineUsers((prev) => new Set([...prev, data.user_id]));
    const handleUserOffline = (data) =>
      setOnlineUsers((prev) => {
        const s = new Set(prev);
        s.delete(data.user_id);
        return s;
      });

    wsService.on("connected", handleConnected);
    wsService.on("user.online", handleUserOnline);
    wsService.on("user.offline", handleUserOffline);

    return () => {
      // Only remove these specific listeners — do NOT disconnect here
      // so useConversation's listeners survive
      wsService.off("connected", handleConnected);
      wsService.off("user.online", handleUserOnline);
      wsService.off("user.offline", handleUserOffline);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ wsService, isConnected, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
}
