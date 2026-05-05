import { apiFetch } from "./api";

// Fetches a user's public lock so you can encrypt messages for them
export async function getUserPublicKey(userId) {
  const response = await apiFetch(`/users/${userId}/key`);
  return response.public_key || response;
}

// Fetches the history of encrypted messages between you and another user
export async function getMessageHistory(otherUserId) {
  return await apiFetch(`/messages/${otherUserId}`);
}

// Sends the mathematically locked payload to the database
export async function sendMessageOffline(recipientId, encryptedPayload) {
  return await apiFetch(`/messages/${recipientId}`, {
    method: "POST",
    body: JSON.stringify(encryptedPayload),
  });
}

// Searches the Koyeb database for other users
export async function searchUsers(query) {
  return await apiFetch(`/users/search?q=${query}`);
}
