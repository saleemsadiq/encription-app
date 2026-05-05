import { useSocket } from "./useSocket";

// Give it a userId, and it instantly returns a boolean (true = online, false = offline)
export function usePresence(userId) {
  const { onlineUsers } = useSocket();
  return onlineUsers.has(userId);
}
