import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./useAuth";
import {
  getMessageHistory,
  sendMessageOffline,
  getUserPublicKey,
} from "../services/messages";
import { wsService } from "../services/websocket";
import { getPrivateKey } from "../services/keyStore";
import { decryptMessage, encryptMessage } from "../services/crypto";

async function decryptOne(msg, myPrivateKey, currentUserId) {
  const isSentByMe = msg.from_user_id === currentUserId;
  const encryptedAesKey = isSentByMe
    ? msg.payload.encryptedKeyForSelf
    : msg.payload.encryptedKey;
  try {
    const plaintext = await decryptMessage(
      encryptedAesKey,
      msg.payload.ciphertext,
      msg.payload.iv,
      myPrivateKey
    );
    return { ...msg, plaintext, decryptionError: false };
  } catch {
    return { ...msg, plaintext: "[could not decrypt]", decryptionError: true };
  }
}

export function useConversation(otherUserId) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recipientPubKey, setRecipientPubKey] = useState(null);

  // ── 1. Load history on conversation change ─────────────────────────────
  useEffect(() => {
    if (!otherUserId || !user) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setMessages([]);
      try {
        const [pubKey, myPrivateKey, rawHistory] = await Promise.all([
          getUserPublicKey(otherUserId),
          getPrivateKey(),
          getMessageHistory(otherUserId),
        ]);

        if (cancelled) return;
        setRecipientPubKey(pubKey);

        const decrypted = await Promise.all(
          rawHistory.map((msg) => decryptOne(msg, myPrivateKey, user.id))
        );
        if (!cancelled) setMessages(decrypted);
      } catch {
        if (!cancelled) setError("Failed to load secure conversation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [otherUserId, user]);

  // ── 2. WebSocket listeners ─────────────────────────────────────────────
  useEffect(() => {
    if (!otherUserId || !user) return;

    const handleIncoming = async (data) => {
      // Only handle messages that belong to this conversation
      const belongsHere =
        data.from_user_id === otherUserId || data.to_user_id === otherUserId;
      if (!belongsHere) return;

      try {
        const myPrivateKey = await getPrivateKey();
        const decrypted = await decryptOne(data, myPrivateKey, user.id);
        setMessages((prev) => {
          // Deduplicate — replace optimistic temp message if ids match,
          // otherwise just prepend
          if (prev.some((m) => m.id === decrypted.id)) return prev;
          // Also replace any temp message that has the same payload ciphertext
          // (sent via WS frame — those don't have a server id yet)
          const withoutTemp = prev.filter((m) => m._temp !== true);
          return [decrypted, ...withoutTemp];
        });
      } catch {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.id)) return prev;
          return [
            {
              ...data,
              plaintext: "[could not decrypt]",
              decryptionError: true,
            },
            ...prev,
          ];
        });
      }
    };

    // On reconnect — refetch history to catch messages missed while offline
    const handleReconnect = (connected) => {
      if (!connected) return;
      getMessageHistory(otherUserId)
        .then(async (rawHistory) => {
          const myPrivateKey = await getPrivateKey();
          const decrypted = await Promise.all(
            rawHistory.map((msg) => decryptOne(msg, myPrivateKey, user.id))
          );
          setMessages(decrypted);
        })
        .catch(() => {});
    };

    wsService.on("message.receive", handleIncoming);
    wsService.on("connected", handleReconnect);

    return () => {
      wsService.off("message.receive", handleIncoming);
      wsService.off("connected", handleReconnect);
    };
  }, [otherUserId, user]);

  // ── 3. Send ────────────────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (plaintext) => {
      if (!recipientPubKey || !plaintext.trim()) return;
      try {
        const myPubKey = await getUserPublicKey(user.id);
        const encryptedPayload = await encryptMessage(
          plaintext,
          recipientPubKey,
          myPubKey
        );

        if (wsService.ws && wsService.ws.readyState === window.WebSocket.OPEN) {
          // Send via WebSocket for real-time delivery to recipient
          wsService.sendFrame("message.send", {
            to: otherUserId,
            payload: encryptedPayload,
          });

          // Optimistic UI — show immediately with a temp flag so the
          // incoming message.receive event can cleanly replace it
          const tempMsg = {
            id: crypto.randomUUID(),
            _temp: true,
            from_user_id: user.id,
            to_user_id: otherUserId,
            payload: encryptedPayload,
            plaintext,
            decryptionError: false,
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => [tempMsg, ...prev]);
        } else {
          // WebSocket down — fall back to HTTP POST
          const newMsg = await sendMessageOffline(
            otherUserId,
            encryptedPayload
          );
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [{ ...newMsg, plaintext, decryptionError: false }, ...prev];
          });
        }
      } catch (err) {
        setError("Failed to send message.");
        throw err;
      }
    },
    [recipientPubKey, otherUserId, user]
  );

  return { messages, loading, error, sendMessage, recipientPubKey };
}
