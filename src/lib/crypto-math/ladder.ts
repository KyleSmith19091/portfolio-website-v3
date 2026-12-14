// Chapter 07: Curve25519 and the Montgomery ladder, by hand (RFC 7748), plus the same ladder on a toy curve.
//
// Every value the chapter shows for X25519 (the clamped scalar, each rung of the ladder, the public key,
// the shared secret) comes from here, and the tests check it against @noble/curves and RFC 7748's test
// vectors. Target is ES2017, so BigInt constants are built with BigInt() rather than literals.
import { FieldCurve, FPoint, fAdd } from "./curve-field";

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

// ---- Curve25519: v² = u³ + 486662u² + u over F_p, p = 2²⁵⁵ − 19 ----

export const P = TWO ** BigInt(255) - BigInt(19);
export const A = BigInt(486662);
// (A − 2) / 4, the constant the ladder's doubling formula uses
export const A24 = BigInt(121665);
// The base point is the one with u = 9
export const BASE_U = BigInt(9);
// Number of points in the base point's group (a prime), and the cofactor: the whole curve has 8ℓ points
export const ORDER = TWO ** BigInt(252) + BigInt("27742317777372353535851937790883648493");
export const COFACTOR = 8;

export const fmod = (n: bigint, m = P) => ((n % m) + m) % m;

// Square-and-multiply in F_p
export const fpow = (base: bigint, exp: bigint, m = P) => {
    let r = ONE;
    let b = fmod(base, m);
    let e = exp;
    while (e > ZERO) {
        if ((e & ONE) === ONE) r = (r * b) % m;
        b = (b * b) % m;
        e >>= ONE;
    }
    return r;
};

// Division in F_p: multiply by z^(p−2), which is 1/z by Fermat's little theorem
export const finv = (z: bigint) => fpow(z, P - TWO);

// Bytes are little-endian in X25519
export const fromLE = (bytes: ArrayLike<number>) => {
    let n = ZERO;
    for (let i = bytes.length - 1; i >= 0; i--) n = (n << BigInt(8)) | BigInt(bytes[i]);
    return n;
};
export const toLE = (n: bigint, length = 32) => {
    const out = new Uint8Array(length);
    let v = n;
    for (let i = 0; i < length; i++) {
        out[i] = Number(v & BigInt(0xff));
        v >>= BigInt(8);
    }
    return out;
};

// A u-coordinate on the wire: 32 bytes, top bit ignored
export const decodeU = (bytes: Uint8Array) => {
    const b = Uint8Array.from(bytes);
    b[31] &= 127;
    return fromLE(b);
};
export const encodeU = (u: bigint) => toLE(fmod(u));

// "Clamping" a 32-byte secret: clear the low 3 bits (a multiple of the cofactor 8), clear bit 255 and set
// bit 254 (every scalar has the same length, so the ladder always takes 255 steps)
export const clamp = (secret: Uint8Array) => {
    const b = Uint8Array.from(secret);
    b[0] &= 248;
    b[31] &= 127;
    b[31] |= 64;
    return { bytes: b, scalar: fromLE(b) };
};

// Which bits clamping changed, as bit indices (0 = least significant)
export const clampedBits = (secret: Uint8Array) => {
    const before = fromLE(secret);
    const after = clamp(secret).scalar;
    const diff = before ^ after;
    const out: number[] = [];
    for (let i = 0; i < 256; i++) if (((diff >> BigInt(i)) & ONE) === ONE) out.push(i);
    return out;
};

// x-only projective point: u = x / z, and z = 0 is the point at infinity O
export type XZ = { x: bigint; z: bigint };
export const affine = ({ x, z }: XZ): bigint | null => (z === ZERO ? null : fmod(x * finv(z)));

// One rung: the bit read, the scalar read so far, and the pair (R0, R1) = (k·G, (k+1)·G) after the step
export type Rung = { t: number; bit: number; prefix: bigint; r0: XZ; r1: XZ };

// RFC 7748 §5: one differential add and one doubling per bit, whatever the bit is, using only u-coordinates.
// Reads bits t = bits − 1 … 0. R0 starts at O and R1 at the input point.
export const ladderTrace = (k: bigint, u: bigint, bits = 255) => {
    const x1 = fmod(u);
    let x2 = ONE, z2 = ZERO, x3 = x1, z3 = ONE;
    let swap = 0;
    const rungs: Rung[] = [];
    for (let t = bits - 1; t >= 0; t--) {
        const bit = Number((k >> BigInt(t)) & ONE);
        // Constant-time code does this with a masked swap; the result is the same
        if (swap ^ bit) { [x2, x3] = [x3, x2]; [z2, z3] = [z3, z2]; }
        swap = bit;
        const a = fmod(x2 + z2), aa = (a * a) % P;
        const b = fmod(x2 - z2), bb = (b * b) % P;
        const e = fmod(aa - bb);
        const c = fmod(x3 + z3), d = fmod(x3 - z3);
        const da = (d * a) % P, cb = (c * b) % P;
        x3 = fmod((da + cb) * (da + cb));
        z3 = fmod(x1 * fmod((da - cb) * (da - cb)));
        x2 = (aa * bb) % P;
        z2 = fmod(e * (aa + A24 * e));
        const r0 = swap ? { x: x3, z: z3 } : { x: x2, z: z2 };
        const r1 = swap ? { x: x2, z: z2 } : { x: x3, z: z3 };
        rungs.push({ t, bit, prefix: k >> BigInt(t), r0, r1 });
    }
    const last = rungs[rungs.length - 1].r0;
    return { rungs, u: affine(last) ?? ZERO };
};

// X25519(secret, u): clamp, climb the ladder, encode the u-coordinate of the result
export const x25519 = (secret: Uint8Array, u: Uint8Array) => encodeU(ladderTrace(clamp(secret).scalar, decodeU(u)).u);
export const baseU = () => encodeU(BASE_U);
export const publicKey = (secret: Uint8Array) => x25519(secret, baseU());

// How much work the ladder does for a 255-bit scalar, against hopping one point at a time
export const LADDER_COST = { rungs: 255, perRung: { adds: 1, doubles: 1 } } as const;

// ---- The same ladder on a toy curve over F_p, where every rung can be drawn ----

export type ToyRung = { bit: number; k0: number; k1: number; R0: FPoint; R1: FPoint };

// Montgomery ladder with whole points: bit 1 → (R0 + R1, 2·R1), bit 0 → (2·R0, R0 + R1). R1 − R0 = G throughout.
export const toyLadder = (c: FieldCurve, G: { x: number; y: number }, k: number) => {
    let R0: FPoint = null, R1: FPoint = G, k0 = 0, k1 = 1;
    const bits = k.toString(2).split("").map(Number);
    const rungs: ToyRung[] = [];
    for (const bit of bits) {
        if (bit) { R0 = fAdd(c, R0, R1); R1 = fAdd(c, R1, R1); k0 = k0 + k1; k1 = 2 * k1; }
        else { R1 = fAdd(c, R0, R1); R0 = fAdd(c, R0, R0); k1 = k0 + k1; k0 = 2 * k0; }
        rungs.push({ bit, k0, k1, R0, R1 });
    }
    return { bits, rungs, result: R0 };
};

// k·G by hopping (adding G one at a time), for checking the ladder
export const hopMultiply = (c: FieldCurve, G: { x: number; y: number }, k: number): FPoint => {
    let R: FPoint = null;
    for (let i = 0; i < k; i++) R = fAdd(c, R, G);
    return R;
};
