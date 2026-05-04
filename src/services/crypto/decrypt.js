import { base64ToBuffer } from "../../utils/base64";

export async function decryptMessage(
  encryptedAesKeyBase64,
  ciphertextBase64,
  ivBase64,
  myPrivateKey
) {
  const encryptedAesKeyBuffer = base64ToBuffer(encryptedAesKeyBase64);
  const ciphertextBuffer = base64ToBuffer(ciphertextBase64);
  const iv = new Uint8Array(base64ToBuffer(ivBase64));

  const rawAesKey = await window.crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    myPrivateKey,
    encryptedAesKeyBuffer
  );

  const aesKey = await window.crypto.subtle.importKey(
    "raw",
    rawAesKey,
    { name: "AES-GCM" },
    false,
    ["decrypt"]
  );

  const plaintextBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    aesKey,
    ciphertextBuffer
  );

  const decoder = new TextDecoder();
  return decoder.decode(plaintextBuffer);
}
