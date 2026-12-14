// Chapter 04: AES, written out by hand so every intermediate state can be drawn.
//
// The state is 16 bytes in column-major order, as FIPS-197 lays it out: byte i sits at row i % 4,
// column ⌊i / 4⌋. Every function returns a new array. This is a teaching implementation (not constant
// time); it's checked against the FIPS-197 vectors and @noble/ciphers in aes.test.ts.

// ---- Arithmetic in GF(2⁸): bytes are polynomials over GF(2), reduced mod x⁸ + x⁴ + x³ + x + 1 ----

// Multiply by x (i.e. by 2): shift left, and if a bit fell off the top, XOR in 0x1b (the reduction)
export const xtime = (b: number) => ((b << 1) ^ (b & 0x80 ? 0x1b : 0)) & 0xff;

// a · b: add (XOR) a·xⁱ for every bit i set in b
export const gmul = (a: number, b: number) => {
    let out = 0;
    for (; b; b >>= 1, a = xtime(a)) if (b & 1) out ^= a;
    return out;
};

// Multiplicative inverse (0 maps to 0): a²⁵⁴ = a⁻¹, because the non-zero bytes form a group of order 255
export const gfInverse = (a: number) => {
    let out = 1;
    for (let e = 254, p = a; e; e >>= 1, p = gmul(p, p)) if (e & 1) out = gmul(out, p);
    return a ? out : 0;
};

export const rotl8 = (b: number, n: number) => ((b << n) | (b >> (8 - n))) & 0xff;

// The affine step after inversion: b ⊕ rotl(b,1) ⊕ rotl(b,2) ⊕ rotl(b,3) ⊕ rotl(b,4) ⊕ 0x63
export const affine = (b: number) => b ^ rotl8(b, 1) ^ rotl8(b, 2) ^ rotl8(b, 3) ^ rotl8(b, 4) ^ 0x63;

// The S-box, built rather than pasted: S(b) = affine(b⁻¹)
export const SBOX = Uint8Array.from({ length: 256 }, (_, b) => affine(gfInverse(b)));
export const INV_SBOX = (() => {
    const inv = new Uint8Array(256);
    SBOX.forEach((s, b) => (inv[s] = b));
    return inv;
})();

// ---- The four moves ----

export type State = Uint8Array;
export const at = (r: number, c: number) => r + 4 * c;

export const addRoundKey = (s: State, k: Uint8Array): State => s.map((b, i) => b ^ k[i]);
export const subBytes = (s: State): State => s.map((b) => SBOX[b]);
export const invSubBytes = (s: State): State => s.map((b) => INV_SBOX[b]);

// Row r moves r places to the left
export const shiftRows = (s: State): State => s.map((_, i) => s[at(i % 4, (Math.floor(i / 4) + (i % 4)) % 4)]);
export const invShiftRows = (s: State): State => s.map((_, i) => s[at(i % 4, (Math.floor(i / 4) - (i % 4) + 4) % 4)]);

// Each column times the fixed matrix (rows of 2 3 1 1, rotated) over GF(2⁸)
export const MIX = [
    [2, 3, 1, 1],
    [1, 2, 3, 1],
    [1, 1, 2, 3],
    [3, 1, 1, 2],
];
const INV_MIX = [
    [14, 11, 13, 9],
    [9, 14, 11, 13],
    [13, 9, 14, 11],
    [11, 13, 9, 14],
];
const mixWith = (m: number[][]) => (s: State): State =>
    s.map((_, i) => {
        const r = i % 4, c = Math.floor(i / 4);
        return m[r].reduce((acc, coef, j) => acc ^ gmul(coef, s[at(j, c)]), 0);
    });
export const mixColumns = mixWith(MIX);
export const invMixColumns = mixWith(INV_MIX);

// The working for one output byte of MixColumns: its four products, for the derivation
export const mixTerms = (s: State, r: number, c: number) =>
    MIX[r].map((coef, j) => ({ coef, input: s[at(j, c)], product: gmul(coef, s[at(j, c)]) }));

// ---- Key schedule ----

export const roundsFor = (keyLength: number) => {
    if (keyLength !== 16 && keyLength !== 24 && keyLength !== 32) throw new Error(`AES: key must be 16, 24 or 32 bytes, got ${keyLength}`);
    return keyLength / 4 + 6;
};

// Expand the key into rounds + 1 round keys of 16 bytes (AES-256: 32 bytes → 15 round keys, 240 bytes)
export const expandKey = (key: Uint8Array): Uint8Array[] => {
    const nk = key.length / 4, nr = roundsFor(key.length);
    const words: number[][] = [];
    for (let i = 0; i < nk; i++) words.push(Array.from(key.slice(4 * i, 4 * i + 4)));
    let rcon = 1;
    for (let i = nk; i < 4 * (nr + 1); i++) {
        let w = words[i - 1].slice();
        if (i % nk === 0) {
            w = [SBOX[w[1]] ^ rcon, SBOX[w[2]], SBOX[w[3]], SBOX[w[0]]];
            rcon = xtime(rcon);
        } else if (nk > 6 && i % nk === 4) {
            w = w.map((b) => SBOX[b]);
        }
        words.push(w.map((b, j) => b ^ words[i - nk][j]));
    }
    return Array.from({ length: nr + 1 }, (_, r) => Uint8Array.from(words.slice(4 * r, 4 * r + 4).flat()));
};

// ---- One block, every step recorded ----

export type Op = "input" | "addKey" | "sub" | "shift" | "mix";
export type TraceStep = { round: number; op: Op; state: State };

// Round 0 is the first AddRoundKey. Rounds 1…n−1 are SubBytes, ShiftRows, MixColumns, AddRoundKey;
// the last round skips MixColumns.
export const traceBlock = (key: Uint8Array, block: Uint8Array, keys = expandKey(key)): TraceStep[] => {
    if (block.length !== 16) throw new Error("AES: a block is 16 bytes");
    const nr = keys.length - 1;
    let s: State = block.slice();
    const out: TraceStep[] = [{ round: 0, op: "input", state: s }];
    const push = (round: number, op: Op, next: State) => out.push({ round, op, state: (s = next) });
    push(0, "addKey", addRoundKey(s, keys[0]));
    for (let r = 1; r <= nr; r++) {
        push(r, "sub", subBytes(s));
        push(r, "shift", shiftRows(s));
        if (r < nr) push(r, "mix", mixColumns(s));
        push(r, "addKey", addRoundKey(s, keys[r]));
    }
    return out;
};

// The state at the end of each round (index 0 = after the first AddRoundKey)
export const roundStates = (trace: TraceStep[]) => trace.filter((t) => t.op === "addKey").map((t) => t.state);

export const encryptBlock = (key: Uint8Array, block: Uint8Array, keys = expandKey(key)) => {
    const trace = traceBlock(key, block, keys);
    return trace[trace.length - 1].state;
};

export const decryptBlock = (key: Uint8Array, block: Uint8Array, keys = expandKey(key)) => {
    const nr = keys.length - 1;
    let s = addRoundKey(block, keys[nr]);
    for (let r = nr - 1; r >= 0; r--) {
        s = invSubBytes(invShiftRows(s));
        s = addRoundKey(s, keys[r]);
        if (r > 0) s = invMixColumns(s);
    }
    return s;
};

// ---- Modes ----

const blocks = (data: Uint8Array) => {
    if (data.length % 16) throw new Error("ECB: data must be a whole number of 16-byte blocks");
    return Array.from({ length: data.length / 16 }, (_, i) => data.subarray(16 * i, 16 * i + 16));
};

// ECB: every block encrypted on its own, with the same key. Equal blocks in, equal blocks out.
export const ecbEncrypt = (key: Uint8Array, data: Uint8Array) => {
    const keys = expandKey(key);
    const out = new Uint8Array(data.length);
    blocks(data).forEach((b, i) => out.set(encryptBlock(key, b, keys), 16 * i));
    return out;
};

// Counter block i: the 16-byte nonce plus i, as one big-endian 128-bit number (as @noble/ciphers' ctr)
export const counterBlock = (nonce: Uint8Array, i: number) => {
    const out = nonce.slice();
    let carry = i;
    for (let j = 15; j >= 0 && carry; j--) {
        const sum = out[j] + (carry % 256);
        out[j] = sum & 0xff;
        carry = Math.floor(carry / 256) + (sum >> 8);
    }
    return out;
};

// CTR: AES turns (key, nonce, counter) into a page of keystream as long as the message
export const ctrKeystream = (key: Uint8Array, nonce: Uint8Array, length: number) => {
    const keys = expandKey(key);
    const out = new Uint8Array(length);
    for (let i = 0; 16 * i < length; i++) out.set(encryptBlock(key, counterBlock(nonce, i), keys).subarray(0, length - 16 * i), 16 * i);
    return out;
};

export const ctrEncrypt = (key: Uint8Array, nonce: Uint8Array, data: Uint8Array) => {
    const ks = ctrKeystream(key, nonce, data.length);
    return data.map((b, i) => b ^ ks[i]);
};

// ---- Avalanche ----

export const popcount = (b: number) => {
    let n = 0;
    for (; b; b &= b - 1) n++;
    return n;
};

export const bitDiff = (a: Uint8Array, b: Uint8Array) => a.reduce((n, x, i) => n + popcount(x ^ b[i]), 0);

// How many of the 128 bits differ after each round, for two blocks under the same key
export const avalanche = (key: Uint8Array, a: Uint8Array, b: Uint8Array) => {
    const keys = expandKey(key);
    const ra = roundStates(traceBlock(key, a, keys)), rb = roundStates(traceBlock(key, b, keys));
    return ra.map((s, i) => bitDiff(s, rb[i]));
};

// ---- Byte multiplication worked by hand (for the inversion step) ----

// a · b as long multiplication on bits: one copy of a, shifted left i places, for every 1 bit i of b,
// XORed together (no carries) into a product up to 15 bits wide. Then, while it's wider than 8 bits,
// XOR in 1 0001 1011 (0x11b) lined up under the leftmost 1. What's left is gmul(a, b).
export const mulTrace = (a: number, b: number) => {
    const shifts = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => (b >> i) & 1);
    let p = shifts.reduce((acc, i) => acc ^ (a << i), 0);
    const product = p;
    const reductions: number[] = []; // each entry: how far 0x11b is shifted left
    for (let top = 14; top >= 8; top--) {
        if ((p >> top) & 1) {
            reductions.push(top - 8);
            p ^= 0x11b << (top - 8);
        }
    }
    return { shifts, product, reductions, result: p };
};
