import { apiFetch, setAccessToken, setRefreshToken } from "./api";
import { generateRSAKeyPair, wrapPrivateKey, unwrapPrivateKey } from "./crypto";
import { savePrivateKey, clearPrivateKey } from "./keyStore";
import { bufferToBase64 } from "../utils/base64";

export async function register(username, display_name, password) {
  const keyPair = await generateRSAKeyPair();

  const { wrappedKeyBase64, saltBase64 } = await wrapPrivateKey(
    keyPair.privateKey,
    password
  );

  const publicKeyBuffer = await window.crypto.subtle.exportKey(
    "spki",
    keyPair.publicKey
  );
  const publicKeyBase64 = bufferToBase64(publicKeyBuffer);

  const payload = {
    username,
    display_name,
    password,
    public_key: publicKeyBase64,
    wrapped_private_key: wrappedKeyBase64,
    pbkdf2_salt: saltBase64,
  };

  const response = await apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  await savePrivateKey(keyPair.privateKey);
  setAccessToken(response.access_token);
  // ✅ Store refresh token both in memory and localStorage
  setRefreshToken(response.refresh_token);
  localStorage.setItem("refresh_token", response.refresh_token);

  return response.user;
}

export async function login(username, password) {
  const response = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

  const privateKey = await unwrapPrivateKey(
    response.user.wrapped_private_key,
    password,
    response.user.pbkdf2_salt
  );

  await savePrivateKey(privateKey);
  setAccessToken(response.access_token);
  // ✅ Store refresh token both in memory and localStorage
  setRefreshToken(response.refresh_token);
  localStorage.setItem("refresh_token", response.refresh_token);

  return response.user;
}

export async function logout() {
  const refreshToken = localStorage.getItem("refresh_token");
  if (refreshToken) {
    try {
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch (e) {
      console.error("Logout failed on server, continuing local cleanup");
    }
  }

  // ✅ Clear both memory and localStorage
  setAccessToken(null);
  setRefreshToken(null);
  localStorage.removeItem("refresh_token");
  await clearPrivateKey();
}
