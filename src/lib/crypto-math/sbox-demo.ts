// Chapter 03: the key cancels out, and the S-box.
//
// Two drawings sealed with the same key, Varga XORing the ciphertexts so the key cancels, then the same
// attack against a byte-by-byte S-box. Plus the worked numbers for V (0x56) that the chapter quotes.
import { SBOX, INV_SBOX, affine, gfInverse, rotl8 } from "./aes";
import { Bitmap, blueprintPage, escapeRoute, floorPlan, fromBytes, toBytes } from "./blueprint";
import { xor } from "./otp";

const W = 128;
const H = 80;

const picture = (bytes: Uint8Array): Bitmap => fromBytes(bytes, W, H);

// ---- Two drawings, one key ----

export const twoTime = () => {
    const m1 = toBytes(floorPlan());
    const m2 = toBytes(escapeRoute());
    const k = blueprintPage();
    const c1 = xor(m1, k);
    const c2 = xor(m2, k);
    return {
        m1: picture(m1),
        m2: picture(m2),
        k: picture(k),
        c1: picture(c1),
        c2: picture(c2),
        // What Varga gets from c1 ⊕ c2: the key is gone, both drawings remain
        overlay: picture(xor(c1, c2)),
    };
};

// ---- The same attack against an S-box: c = S(m ⊕ k), one byte at a time ----

export const sub = (bytes: Uint8Array) => bytes.map((b) => SBOX[b]);

export const substituted = () => {
    const m1 = toBytes(floorPlan());
    const m2 = toBytes(escapeRoute());
    const k = blueprintPage();
    const c1 = sub(xor(m1, k));
    const c2 = sub(xor(m2, k));
    const overlay = xor(c1, c2);
    return {
        c1: picture(c1),
        c2: picture(c2),
        overlay: picture(overlay),
        // Bytes where the two drawings agree still cancel to 0: the silhouette that survives
        equalBytes: m1.reduce((n, b, i) => n + (b === m2[i] ? 1 : 0), 0),
        totalBytes: m1.length,
    };
};

// ---- Worked numbers for one byte: V ----

export const V = 0x56;
export const A = 0x41;

// The two moves that build S(b): invert, then mix the bits
export const recipe = (b = V) => {
    const inv = gfInverse(b);
    return {
        b,
        inv,
        rotations: [0, 1, 2, 3, 4].map((r) => rotl8(inv, r)),
        constant: 0x63,
        out: affine(inv),
    };
};

// Inverse table: the Insider's way back
export const unsub = (b: number) => INV_SBOX[b];

// Bytes the bare inversion leaves where they were (0 and 1); the S-box has none
export const fixedPoints = (f: (b: number) => number) => Array.from({ length: 256 }, (_, b) => b).filter((b) => f(b) === b);

// The best XOR pattern Varga can find: over every input difference d, the most inputs x that share one
// output difference S(x) ⊕ S(x ⊕ d). For the AES S-box that's 4 out of 256.
export const differentialUniformity = (s: ArrayLike<number> = SBOX) => {
    let best = 0;
    for (let d = 1; d < 256; d++) {
        const counts = new Uint16Array(256);
        for (let x = 0; x < 256; x++) counts[s[x] ^ s[x ^ d]]++;
        for (const c of counts) best = Math.max(best, c);
    }
    return best;
};

// ---- Step two, the bit mixing, taken apart ----

// The byte XORed with n rotated copies of itself in total (AES uses 5: the byte and 4 rotations)
export const mixCopies = (b: number, n: number) => {
    let out = 0;
    for (let r = 0; r < n; r++) out ^= rotl8(b, r);
    return out;
};

// How many different outputs survive mixing with n copies. Even n cancels (ff → 00, like 00), so
// bytes collide and the table can't be undone; odd n keeps all 256.
export const survivors = (n: number) => new Set(Array.from({ length: 256 }, (_, b) => mixCopies(b, n))).size;

// Which input bits feed output bit i (bit 0 = rightmost): itself and the four to its right, wrapping
export const sources = (i: number) => [0, 1, 2, 3, 4].map((r) => (i - r + 8) % 8);

// Invert and mix, but without the constant: 00 and c5 land on themselves
export const withoutConstant = (b: number) => mixCopies(gfInverse(b), 5);

// Bytes that land on their exact opposite (every bit flipped)
export const oppositePoints = (f: (b: number) => number) => Array.from({ length: 256 }, (_, b) => b).filter((b) => f(b) === (b ^ 0xff));

// ---- Ways to fill the table, before AES's recipe ----

// A table shuffled "by hand": a fixed, seeded shuffle of all 256 bytes. Undo-able and messy, but
// nobody can check where it came from.
export const SHUFFLED = (() => {
    let seed = 0x1a2b3c4d;
    const rand = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const t = Uint8Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [t[i], t[j]] = [t[j], t[i]];
    }
    return t;
})();

// A formula anyone can check: times 3, keeping the bottom 8 bits. Undo-able (3 is odd), but neighbours
// stay neighbours: 56, 57, 58 → 02, 05, 08.
export const timesThree = (b: number) => (b * 3) & 0xff;
