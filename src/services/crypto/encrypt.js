import { base64ToBuffer, bufferToBase64 } from "../../utils/base64";

async function importPublicKey(keyInput) {
  if (keyInput && keyInput.type === "public") return keyInput;

  const keyString =
    typeof keyInput === "string" ? keyInput : keyInput?.public_key;

  if (!keyString) throw new Error("Invalid public key data");

  const keyBuffer = base64ToBuffer(keyString);

  return await window.crypto.subtle.importKey(
    "spki",
    keyBuffer,
    { name: "RSA-OAEP", hash: "SHA-256" },
    true,
    ["encrypt"]
  );
}

export async function encryptMessage(
  plaintext,
  recipientPubKeyData,
  myPubKeyData
) {
  const recipientKey = await importPublicKey(recipientPubKeyData);
  const myKey = await importPublicKey(myPubKeyData);

  const aesKey = await window.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encodedMessage = new TextEncoder().encode(plaintext);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    aesKey,
    encodedMessage
  );

  const rawAesKey = await window.crypto.subtle.exportKey("raw", aesKey);

  const encryptedKeyForRecipient = await window.crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    recipientKey,
    rawAesKey
  );

  const encryptedKeyForSelf = await window.crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    myKey,
    rawAesKey
  );

  return {
    ciphertext: bufferToBase64(ciphertextBuffer),
    iv: bufferToBase64(iv),
    encryptedKey: bufferToBase64(encryptedKeyForRecipient),
    encryptedKeyForSelf: bufferToBase64(encryptedKeyForSelf),
  };
}
