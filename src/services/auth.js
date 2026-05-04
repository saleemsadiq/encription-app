import { apiFetch, setAccessToken } from "./api";
import { generateRSAKeyPair, wrapPrivateKey, unwrapPrivateKey } from "./crypto";
import { savePrivateKey, clearPrivateKey } from "./keyStore";
import { bufferToBase64 } from "../utils/base64";

export async function register(username, display_name, password) {
  //  Generate keys client-side first
  const keyPair = await generateRSAKeyPair();

  //  Wrap the private key with the user's password
  const { wrappedKeyBase64, saltBase64 } = await wrapPrivateKey(
    keyPair.privateKey,
    password
  );

  //  Export the public key as Base64
  const publicKeyBuffer = await window.crypto.subtle.exportKey(
    "spki",
    keyPair.publicKey
  );
  const publicKeyBase64 = bufferToBase64(publicKeyBuffer);

  //  Send the payload to the server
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

  //  Success! Save the raw private key securely and store the tokens
  await savePrivateKey(keyPair.privateKey);
  setAccessToken(response.access_token);
  localStorage.setItem("refresh_token", response.refresh_token);

  return response.user;
}

export async function login(username, password) {
  // Fetch the user profile and wrapped keys from the server
  const response = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

  // Re-derive the wrapping key from the password to unlock the private key
  const privateKey = await unwrapPrivateKey(
    response.user.wrapped_private_key,
    password,
    response.user.pbkdf2_salt
  );

  // Save the unlocked private key back into IndexedDB
  await savePrivateKey(privateKey);
  setAccessToken(response.access_token);
  localStorage.setItem("refresh_token", response.refresh_token);

  return response.user;
}

export async function logout() {
  const refreshToken = localStorage.getItem("refresh_token");
  if (refreshToken) {
    try {
      // Tell the server to revoke the refresh token
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch (e) {
      console.error("Logout failed on server, continuing local cleanup");
    }
  }

  // Wipe all memory, tokens, and IndexedDB keys
  setAccessToken(null);
  localStorage.removeItem("refresh_token");
  await clearPrivateKey();
}
