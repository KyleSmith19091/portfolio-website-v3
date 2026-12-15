// Chapter 04: a number used once.
//
// The same two drawings as chapter 03, now sealed with real AES-256 in counter mode (CTR): AES turns
// (key, nonce, counter) into a keystream, and the drawing is XORed with it. Different nonces give
// unrelated keystreams, so Varga's c1 ⊕ c2 is pure noise; a reused nonce brings both drawings back.
import { ctrKeystream } from "./aes";
import { Bitmap, escapeRoute, floorPlan, fromBytes, toBytes } from "./blueprint";
import { xor } from "./otp";
import { LINE_KEY, PLAN_LINE, derive, encode } from "./plan-line";

export const KEY = LINE_KEY;

// 12-byte nonces, as in real AES-GCM: random, public, never repeated under one key
export const NONCE_1 = derive("chapter-04/nonce-1", 12);
export const NONCE_2 = derive("chapter-04/nonce-2", 12);
// The 16-byte block AES encrypts for counter value i: the nonce, then i as a 4-byte number
export const counterInput = (nonce: Uint8Array, i: number) => {
    const out = new Uint8Array(16);
    out.set(nonce);
    new DataView(out.buffer).setUint32(12, i);
    return out;
};

// Keystream for a nonce: AES(key, nonce ‖ 0), AES(key, nonce ‖ 1), … laid end to end
export const keystream = (nonce: Uint8Array, length: number) => ctrKeystream(KEY, counterInput(nonce, 0), length);

export const seal = (message: Uint8Array, nonce: Uint8Array) => xor(message, keystream(nonce, message.length));

// One line of the plan: plaintext ⊕ keystream = ciphertext
export const planLine = (nonce = NONCE_1) => {
    const m = encode(PLAN_LINE);
    const ks = keystream(nonce, m.length);
    return { m, ks, c: xor(m, ks) };
};

const picture = (bytes: Uint8Array): Bitmap => fromBytes(bytes, 128, 80);

// Varga's trick against CTR: with different nonces, and with a reused one
export const drawings = () => {
    const m1 = toBytes(floorPlan());
    const m2 = toBytes(escapeRoute());
    const c1 = seal(m1, NONCE_1);
    const c2 = seal(m2, NONCE_2);
    const c2reused = seal(m2, NONCE_1);
    return {
        c1: picture(c1),
        c2: picture(c2),
        c2reused: picture(c2reused),
        overlay: picture(xor(c1, c2)),
        overlayReused: picture(xor(c1, c2reused)),
        // Bytes that cancel to 0 in Varga's overlay: about 1 in 256 by chance with fresh nonces
        zeroBytes: xor(c1, c2).reduce((n, b) => n + (b === 0 ? 1 : 0), 0),
        totalBytes: m1.length,
    };
};
