import { getAccessToken, refreshAccessToken } from "./api";
import { API_BASE_URL } from "../utils/constants";

class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.listeners = new Map();
    this.intentionallyClosed = false;
  }

  connect() {
    const token = getAccessToken();
    if (!token) return;

    const wsUrl = API_BASE_URL.replace(/^http/, "ws") + `/ws?token=${token}`;

    this.intentionallyClosed = false;
    this.ws = new window.WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log("🟢 WebSocket Connected");
      this.reconnectAttempts = 0;
      this.emit("connected", true);
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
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
    };
  }

  async handleReconnect() {
    if (this.intentionallyClosed) return;

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const timeout = Math.min(1000 * 2 ** this.reconnectAttempts, 10000);
      console.log(`⏳ Reconnecting in ${timeout / 1000}s...`);

      setTimeout(async () => {
        try {
          // Get a fresh token before reconnecting so the WS auth doesn't fail
          await refreshAccessToken();
          console.log("🔑 Token refreshed before reconnect");
        } catch {
          console.warn(
            "⚠️ Could not refresh token before reconnect — using existing"
          );
        }
        this.connect();
      }, timeout);
    } else {
      console.error("❌ Max WebSocket reconnect attempts reached.");
    }
  }

  sendFrame(event, payload) {
    if (this.ws && this.ws.readyState === window.WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, ...payload }));
    } else {
      console.warn("WebSocket is not open. Cannot send frame.");
    }
  }

  disconnect() {
    this.intentionallyClosed = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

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

export const wsService = new WebSocketService();
