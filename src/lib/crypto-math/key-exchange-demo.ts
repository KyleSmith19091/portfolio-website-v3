// Chapter 06's story data: what Varga's tap logged when the Architect and the Insider first made a key.
//
// Two 32-byte public numbers, one each way, are the crew's real X25519 public keys (the ones behind
// Exhibit 7, see exhibit7.ts). The next morning's traffic is real AES-256-GCM under the key they made.
import { gcm } from "@noble/ciphers/aes.js";
import { architectPublic, insiderPublic, messageKey } from "./exhibit7";
import { derive, encode } from "./plan-line";

export const FIRST_CONTACT = { sent: "22:40", reply: "22:41", traffic: "09:12" } as const;

// The first sealed message on the new key (never shown in the clear)
export const FIRST_MESSAGE = "Received. Floor plan to follow. -I";
export const FIRST_NONCE = derive("chapter-06/first-message-nonce", 12);

export const firstContact = () => ({
    architect: architectPublic(),
    insider: insiderPublic(),
    traffic: gcm(messageKey(), FIRST_NONCE).encrypt(encode(FIRST_MESSAGE)),
});
