whisperBox Client: A secure end-to-end encrypted messaging app. The server never sees plaintext.

architecture

[whisperbox architecture](docs/architecture.png)

The app has three logical layers:
- **Client** — all encryption and decryption happens here, in the browser, using the Web Crypto API
- **Server** — stores and forwards encrypted blobs, manages identities and authentication, never touches plaintext
- **Transport** — WebSocket for real-time delivery, HTTP POST as offline fallback

encryption flow

**Registration**
1. Browser generates an RSA-OAEP 2048-bit keypair
2. A 128-bit random salt is generated
3. The user's password is run through PBKDF2 (310,000 iterations, SHA-256) to derive an AES-GCM wrapping key
4. The private key is encrypted with the wrapping key and sent to the server alongside the public key and salt
5. The server stores all three — it cannot derive the private key without the user's password

**Login**
1. Server returns `wrapped_private_key` and `pbkdf2_salt`
2. Client re-derives the AES-GCM wrapping key from the entered password + salt
3. Private key is decrypted in memory and stored in IndexedDB as a non-extractable `CryptoKey` object

**Sending a message**
1. Fetch recipient's RSA-OAEP public key from server
2. Generate a fresh 256-bit AES-GCM key and 96-bit IV for this message only
3. Encrypt the plaintext with AES-GCM → `ciphertext`
4. Encrypt the AES key with the recipient's public key → `encryptedKey`
5. Encrypt the AES key with your own public key → `encryptedKeyForSelf` (so you can read sent messages)
6. Send `{ ciphertext, iv, encryptedKey, encryptedKeyForSelf }` to the server

**Receiving a message**
1. Receive the payload from WebSocket or message history
2. Decrypt `encryptedKey` with your RSA private key → AES-GCM key
3. Decrypt `ciphertext` with the AES-GCM key + IV → plaintext

Key management
| Key | Where it lives | Who can access it |
|---|---|---|
| RSA public key | Server database | Anyone (by design) |
| RSA private key (wrapped) | Server database | Nobody — requires password to unwrap |
| RSA private key (unwrapped) | IndexedDB, non-extractable | Current browser session only |
| AES-GCM session key | Memory only, per message | Destroyed after encrypt/decrypt |

The private key is marked `extractable: false` when imported into the browser — the Web Crypto API will refuse to export it as raw bytes. It can only be used for `decrypt()` operations within the same origin.

security trade-offs

**Password = key access** — if a user forgets their password, their private key is unrecoverable. There is no reset flow. This is intentional: any recovery mechanism would require the server to hold key material.

**No forward secrecy** — RSA-OAEP keys are long-lived. If a private key is ever compromised, past messages encrypted to that key can be decrypted. A proper implementation would layer in ephemeral ECDH per session.

**Single device** — the private key lives in IndexedDB on one device. Logging in on a second device re-derives the key from the password, but session state (IndexedDB) is not synced across devices.

**Access token in memory** — the JWT access token lives in JS memory only, not localStorage or cookies. It is wiped on page close. The refresh token follows the same approach.

limitations
- No forward secrecy (see trade-offs above)
- No multi-device key sync
- No message deletion or key rotation
- No typing indicators
- Conversation list does not auto-refresh when a new contact messages you — you must search for them first
- Decryption failure shows a placeholder bubble; the failed ciphertext is not retried

setup

```bash
npm install
npm run dev
```

Requires a modern browser with Web Crypto API support (all major browsers since 2017).
