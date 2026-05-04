import { bufferToBase64, base64ToBuffer } from "../../utils/base64";

export async function deriveWrappingKey(password, saltUint8Array) {
  const encoder = new TextEncoder();
  const passwordKeyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltUint8Array,
      iterations: 100000,
      hash: "SHA-256",
    },
    passwordKeyMaterial,
    { name: "AES-KW", length: 256 },
    false,
    ["wrapKey", "unwrapKey"]
  );
}

export async function wrapPrivateKey(privateKey, password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const wrappingKey = await deriveWrappingKey(password, salt);

  const wrappedPrivateKeyBuffer = await window.crypto.subtle.wrapKey(
    "pkcs8",
    privateKey,
    wrappingKey,
    "AES-KW"
  );

  return {
    wrappedKeyBase64: bufferToBase64(wrappedPrivateKeyBuffer),
    saltBase64: bufferToBase64(salt),
  };
}

export async function unwrapPrivateKey(wrappedKeyBase64, password, saltBase64) {
  const saltBuffer = base64ToBuffer(saltBase64);
  const wrappedKeyBuffer = base64ToBuffer(wrappedKeyBase64);

  const wrappingKey = await deriveWrappingKey(password, saltBuffer);

  return await window.crypto.subtle.unwrapKey(
    "pkcs8",
    wrappedKeyBuffer,
    wrappingKey,
    "AES-KW",
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["decrypt"]
  );
}
