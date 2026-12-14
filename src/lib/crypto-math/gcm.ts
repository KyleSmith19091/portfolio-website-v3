// Chapter 05: AES-GCM by hand, on top of the hand-written AES in aes.ts.
//
// GCM = CTR mode for secrecy + GHASH for integrity. GHASH reads each 16-byte block as an element
// of GF(2¹²⁸) and evaluates a polynomial at the secret point H = AES_k(0¹²⁸). The tag is that
// polynomial masked with AES_k(J₀). Every intermediate value is exposed so the figures can draw it.
// Checked against NIST SP 800-38D / the GCM spec's test vectors and @noble/ciphers' gcm.
import { ctrEncrypt, encryptBlock, expandKey } from "./aes";

// ---- GF(2¹²⁸), as GCM defines it (bit-reflected: the first bit of the block is x⁰) ----

const ONE = BigInt(1);
const ZERO = BigInt(0);
// x¹²⁸ = x⁷ + x² + x + 1, which in GCM's reflected bit order is the byte e1 at the top
const R = BigInt(0xe1) << BigInt(120);

export const toBig = (block: ArrayLike<number>) => Array.from(block).reduce((n, b) => (n << BigInt(8)) | BigInt(b), ZERO);
export const fromBig = (n: bigint) => {
    const out = new Uint8Array(16);
    for (let i = 15; i >= 0; i--) {
        out[i] = Number(n & BigInt(0xff));
        n >>= BigInt(8);
    }
    return out;
};

// SP 800-38D, Algorithm 1: shift-and-add, reducing by R whenever a bit falls off the end
export const gfMul = (x: Uint8Array, y: Uint8Array) => {
    const X = toBig(x);
    let Z = ZERO, V = toBig(y);
    for (let i = 0; i < 128; i++) {
        if ((X >> BigInt(127 - i)) & ONE) Z ^= V;
        V = V & ONE ? (V >> ONE) ^ R : V >> ONE;
    }
    return fromBig(Z);
};

export const xor16 = (a: Uint8Array, b: Uint8Array) => a.map((v, i) => v ^ b[i]);

// H, H², H³ … (gfMul of H with itself)
export const hPower = (h: Uint8Array, n: number) => {
    let p = h;
    for (let i = 1; i < n; i++) p = gfMul(p, h);
    return p;
};

// ---- GHASH ----

// Zero-pad to whole 16-byte blocks
export const padBlocks = (data: Uint8Array) =>
    Array.from({ length: Math.ceil(data.length / 16) }, (_, i) => {
        const out = new Uint8Array(16);
        out.set(data.subarray(16 * i, 16 * i + 16));
        return out;
    });

// The last block: bit lengths of the associated data and the ciphertext, 64 bits each
export const lengthBlock = (aadBytes: number, cipherBytes: number) => {
    const out = new Uint8Array(16);
    const view = new DataView(out.buffer);
    view.setBigUint64(0, BigInt(aadBytes * 8));
    view.setBigUint64(8, BigInt(cipherBytes * 8));
    return out;
};

export type GhashStep = { block: Uint8Array; kind: "aad" | "cipher" | "length"; acc: Uint8Array };

// X₀ = 0, Xᵢ = (Xᵢ₋₁ ⊕ Bᵢ) · H. Returns every block and every accumulator; the last acc is GHASH.
export const ghashTrace = (h: Uint8Array, aad: Uint8Array, c: Uint8Array): GhashStep[] => {
    const blocks: Omit<GhashStep, "acc">[] = [
        ...padBlocks(aad).map((block) => ({ block, kind: "aad" as const })),
        ...padBlocks(c).map((block) => ({ block, kind: "cipher" as const })),
        { block: lengthBlock(aad.length, c.length), kind: "length" },
    ];
    let acc: Uint8Array = new Uint8Array(16);
    return blocks.map((b) => {
        acc = gfMul(xor16(acc, b.block), h);
        return { ...b, acc };
    });
};

export const ghash = (h: Uint8Array, aad: Uint8Array, c: Uint8Array) => {
    const t = ghashTrace(h, aad, c);
    return t[t.length - 1].acc;
};

// ---- GCM ----

// J₀ = nonce ‖ 00000001 for the usual 12-byte nonce. The message's CTR stream starts at J₀ + 1.
export const j0 = (nonce: Uint8Array) => {
    if (nonce.length !== 12) throw new Error("gcm: this walkthrough uses 12-byte nonces");
    const out = new Uint8Array(16);
    out.set(nonce);
    out[15] = 1;
    return out;
};
export const ctrStart = (nonce: Uint8Array) => {
    const out = j0(nonce);
    out[15] = 2;
    return out;
};

export type Sealed = {
    h: Uint8Array; // AES_k(0¹²⁸), the hash key
    j0: Uint8Array;
    mask: Uint8Array; // AES_k(J₀), hides the GHASH value
    ciphertext: Uint8Array;
    trace: GhashStep[];
    tag: Uint8Array;
};

export const gcmSeal = (key: Uint8Array, nonce: Uint8Array, plaintext: Uint8Array, aad = new Uint8Array(0)): Sealed => {
    const keys = expandKey(key);
    const h = encryptBlock(key, new Uint8Array(16), keys);
    const J0 = j0(nonce);
    const mask = encryptBlock(key, J0, keys);
    const ciphertext = ctrEncrypt(key, ctrStart(nonce), plaintext);
    const trace = ghashTrace(h, aad, ciphertext);
    const tag = xor16(trace[trace.length - 1].acc, mask);
    return { h, j0: J0, mask, ciphertext, trace, tag };
};

// The expected tag for a ciphertext (what the receiver recomputes)
export const gcmTag = (key: Uint8Array, nonce: Uint8Array, ciphertext: Uint8Array, aad = new Uint8Array(0)) => {
    const keys = expandKey(key);
    const h = encryptBlock(key, new Uint8Array(16), keys);
    return xor16(ghash(h, aad, ciphertext), encryptBlock(key, j0(nonce), keys));
};

// Constant-time compare, as a real implementation would
export const tagsEqual = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.reduce((d, v, i) => d | (v ^ b[i]), 0) === 0;

// Check first, decrypt only if the tag matches. null = rejected, and nothing is decrypted.
export const gcmOpen = (key: Uint8Array, nonce: Uint8Array, ciphertext: Uint8Array, tag: Uint8Array, aad = new Uint8Array(0)) => {
    if (!tagsEqual(gcmTag(key, nonce, ciphertext, aad), tag)) return null;
    return ctrEncrypt(key, ctrStart(nonce), ciphertext);
};

// What a change Δ to a one-block ciphertext does to the tag: with no associated data,
// T = C₁·H² ⊕ L·H ⊕ AES_k(J₀), so T′ ⊕ T = Δ·H². Computing it needs H, which needs the key.
export const tagShift = (h: Uint8Array, delta: Uint8Array) => {
    const [block] = padBlocks(delta);
    return gfMul(block, hPower(h, 2));
};
