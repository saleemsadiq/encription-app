import { useState, useEffect } from "react";
import { useAuth } from "./useAuth";
import {
  getMessageHistory,
  sendMessageOffline,
  getUserPublicKey,
} from "../services/messages";
import { wsService } from "../services/websocket";
import { getPrivateKey } from "../services/keyStore";
import { decryptMessage, encryptMessage } from "../services/crypto";

export function useConversation(otherUserId) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recipientPubKey, setRecipientPubKey] = useState(null);

  useEffect(() => {
    if (!otherUserId || !user) return;
    let isMounted = true;

    const loadConversation = async () => {
      setLoading(true);
      try {
        const pubKey = await getUserPublicKey(otherUserId);
        if (isMounted) setRecipientPubKey(pubKey);

        const history = await getMessageHistory(otherUserId, user.id);
        if (isMounted) setMessages(history);
      } catch (err) {
        if (isMounted) setError("Failed to load secure conversation.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadConversation();

    // listen for incoming messages
    const handleIncomingMessage = async (data) => {
      // Only process the message if it belongs to the chat we are currently looking at!
      if (
        data.from_user_id === otherUserId ||
        data.to_user_id === otherUserId
      ) {
        try {
          const myPrivateKey = await getPrivateKey();

          // Determine which locked AES key to open
          const aesKeyToUse =
            data.from_user_id === user.id
              ? data.payload.encryptedKeyForSelf
              : data.payload.encryptedKey;

          // Decrypt on the fly
          const plaintext = await decryptMessage(
            aesKeyToUse,
            data.payload.ciphertext,
            data.payload.iv,
            myPrivateKey
          );

          const newUIMessage = { ...data, plaintext, decryptionError: false };

          // Push it to the top of the chat (API returns newest first)
          if (isMounted) {
            setMessages((prev) => [newUIMessage, ...prev]);
          }
        } catch (err) {
          console.error("Failed to decrypt real-time message");
        }
      }
    };

    wsService.on("message.receive", handleIncomingMessage);

    // Cleanup
    return () => {
      isMounted = false;
      wsService.off("message.receive", handleIncomingMessage);
    };
  }, [otherUserId, user]);

  // send message function
  const sendMessage = async (plaintext) => {
    if (!recipientPubKey || !plaintext.trim()) return;

    try {
      // Fetch your own public key to encrypt a copy for yourself
      const myPubKey = await getUserPublicKey(user.id);

      // Lock the message using AES-GCM and RSA-OAEP
      const encryptedPayload = await encryptMessage(
        plaintext,
        recipientPubKey,
        myPubKey
      );

      // Send to Koyeb database
      const newMsg = await sendMessageOffline(otherUserId, encryptedPayload);

      // Optimistic UI update (The Ghost Message Fix)
      setMessages((prev) => [
        { ...newMsg, plaintext, decryptionError: false },
        ...prev,
      ]);
    } catch (err) {
      console.error("Encryption or network failure during send:", err);
      setError("Failed to encrypt and send message.");
      throw err; // Throwing so the MessageInput text box doesn't clear if it fails
    }
  };

  return { messages, loading, error, sendMessage, recipientPubKey };
}
