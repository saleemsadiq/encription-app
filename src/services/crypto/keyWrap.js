import { bufferToBase64, base64ToBuffer } from "../../utils/base64";

async function deriveWrappingKey(password, salt) {
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return window.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 }, // ✅ changed from AES-KW
    false,
    ["encrypt", "decrypt"] // ✅ changed from wrapKey/unwrapKey
  );
}

export async function wrapPrivateKey(privateKey, password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const wrappingKey = await deriveWrappingKey(password, salt);

  // Export to raw bytes first — avoids the 8-byte alignment constraint of AES-KW
  const pkcs8Bytes = await window.crypto.subtle.exportKey("pkcs8", privateKey);

  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    wrappingKey,
    pkcs8Bytes
  );

  // Pack IV + ciphertext into one blob so the server only stores one field
  const combined = new Uint8Array(12 + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), 12);

  return {
    wrappedKeyBase64: bufferToBase64(combined.buffer),
    saltBase64: bufferToBase64(salt),
  };
}

export async function unwrapPrivateKey(wrappedKeyBase64, password, saltBase64) {
  const combined = new Uint8Array(base64ToBuffer(wrappedKeyBase64));
  const iv = combined.slice(0, 12); // first 12 bytes = IV
  const ciphertext = combined.slice(12); // rest = encrypted key

  const wrappingKey = await deriveWrappingKey(
    password,
    base64ToBuffer(saltBase64)
  );

  const pkcs8Bytes = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    wrappingKey,
    ciphertext
  );

  return window.crypto.subtle.importKey(
    "pkcs8",
    pkcs8Bytes,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["decrypt"]
  );
}
