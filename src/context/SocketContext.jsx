import React, { createContext, useEffect, useState } from "react";
import { wsService } from "../services/websocket";
import { useAuth } from "../hooks/useAuth";

export const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth(); // Know when the user logs in/out
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set()); // a set is faster for checking who is online

  useEffect(() => {
    // Only establish a WebSocket connection if we have an authenticated user
    if (user) {
      wsService.connect();

      // event Handlers
      const handleConnected = (status) => setIsConnected(status);

      const handleUserOnline = (data) => {
        setOnlineUsers((prev) => {
          const newSet = new Set(prev);
          newSet.add(data.user_id);
          return newSet;
        });
      };

      const handleUserOffline = (data) => {
        setOnlineUsers((prev) => {
          const newSet = new Set(prev);
          newSet.delete(data.user_id);
          return newSet;
        });
      };

      // Attach Listeners
      wsService.on("connected", handleConnected);
      wsService.on("user.online", handleUserOnline);
      wsService.on("user.offline", handleUserOffline);

      // cleanup on unmount or logout
      return () => {
        wsService.off("connected", handleConnected);
        wsService.off("user.online", handleUserOnline);
        wsService.off("user.offline", handleUserOffline);
        wsService.disconnect();
        setOnlineUsers(new Set());
      };
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ wsService, isConnected, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
}
