import { getAccessToken } from "./api";
import { API_BASE_URL } from "../utils/constants";

class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.listeners = new Map(); // Stores callbacks for different events
    this.intentionallyClosed = false;
  }

  // Connect to the server
  connect() {
    const token = getAccessToken();
    if (!token) return;

    // Convert https:// URL to wss:// for secure WebSockets
    const wsUrl = API_BASE_URL.replace(/^http/, "ws") + `/ws?token=${token}`;

    this.intentionallyClosed = false;
    this.ws = new window.WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log("🟢 WebSocket Connected");
      this.reconnectAttempts = 0; // Reset attempts on success
      this.emit("connected", true);
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // The server sends events like "message.receive", "user.online", etc.
        if (data.event) {
          this.emit(data.event, data);
        }
      } catch (err) {
        console.error("Failed to parse WS message:", err);
      }
    };

    this.ws.onclose = () => {
      console.log("🔴 WebSocket Disconnected");
      this.emit("connected", false);
      this.handleReconnect();
    };

    this.ws.onerror = (error) => {
      console.error("WebSocket Error:", error);
      // The onclose event will fire immediately after this and handle reconnects
    };
  }

  // Auto-Reconnect Logic
  handleReconnect() {
    if (this.intentionallyClosed) return; // Don't reconnect if the user logged out

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const timeout = Math.min(1000 * 2 ** this.reconnectAttempts, 10000); // Exponential backoff
      console.log(`⏳ Reconnecting in ${timeout / 1000}s...`);
      setTimeout(() => this.connect(), timeout);
    } else {
      console.error("❌ Max WebSocket reconnect attempts reached.");
    }
  }

  // send a message over the socket (alternative to HTTP fallback)
  sendFrame(event, payload) {
    if (this.ws && this.ws.readyState === window.WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, ...payload }));
    } else {
      console.warn("WebSocket is not open. Cannot send frame.");
      // In a full app, you might queue this or fallback to the HTTP POST here
    }
  }

  //Close the connection completely (Used on Logout)
  disconnect() {
    this.intentionallyClosed = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  // Event Emitter Logic (So React can listen to the socket)

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((callback) => callback(data));
    }
  }
}

// Export a single instance so the whole app shares the same connection
export const wsService = new WebSocketService();
