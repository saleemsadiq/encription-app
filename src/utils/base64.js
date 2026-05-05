export function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function base64ToBuffer(data) {
  // Smart extract: If the server sends an object, pull out the key
  let base64 = data;
  if (typeof data === "object" && data !== null) {
    base64 = data.public_key || data.wrapped_private_key || "";
  }

  if (typeof base64 !== "string") {
    return new Uint8Array(0).buffer; // Prevent crash
  }

  // Clean the string of bad characters before decoding
  const cleanBase64 = base64
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/\s/g, "");

  const binaryString = window.atob(cleanBase64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);

  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}
