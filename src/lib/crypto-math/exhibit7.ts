// Exhibit 7: the one message Varga never reads. Sealed for real, so the epilogue can open it for real.
//
// The key isn't arbitrary: it comes from the crew's actual handshake, so every chapter's
// primitive is load-bearing. Architect and Insider each hold an X25519 key pair; their shared
// secret goes through HKDF-SHA256 to give an AES-256-GCM key.
import { x25519 } from "@noble/curves/ed25519.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { gcm } from "@noble/ciphers/aes.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/ciphers/utils.js";

// Fixed so the article is the same for every reader. (Never hard-code real private keys.)
export const ARCHITECT_PRIVATE = hexToBytes("a8f3c1e09b5d27460e1f9c3b7a6d58e2c4b1907f3e6a2d815c9b0e7f4a3d2c61");
export const INSIDER_PRIVATE = hexToBytes("5e2b9d07c4a1f86e3b0d72c95a1e4f38d6b209c71e5a3f84b0c6d29e7f1a5b03");
export const NONCE = hexToBytes("4c414e5445524e0000000007"); // "LANTERN" ‖ 0 ‖ 7

export const PLAINTEXT =
    "It never left the building. Gallery 9, behind the copy we hung on the 21st. Collect it in a year. -A";

const INFO = utf8ToBytes("lantern-job/exhibit-7");

export const architectPublic = () => x25519.getPublicKey(ARCHITECT_PRIVATE);
export const insiderPublic = () => x25519.getPublicKey(INSIDER_PRIVATE);

// Either side computes the same shared secret
export const sharedSecret = () => x25519.getSharedSecret(ARCHITECT_PRIVATE, insiderPublic());

export const messageKey = () => hkdf(sha256, sharedSecret(), undefined, INFO, 32);

// ciphertext ‖ 16-byte tag
export const sealExhibit7 = () => gcm(messageKey(), NONCE).encrypt(utf8ToBytes(PLAINTEXT));

export const openExhibit7 = (sealed: Uint8Array, key = messageKey()) =>
    new TextDecoder().decode(gcm(key, NONCE).decrypt(sealed));

export const exhibit7Hex = () => bytesToHex(sealExhibit7());
