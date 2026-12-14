// Chapter 06: clock (modular) arithmetic and Diffie–Hellman.
//
// Two layers: a toy clock small enough to draw (p = 23, g = 5) and a real-size one (the 2048-bit
// MODP group from RFC 3526, the classic "finite-field" Diffie–Hellman). Every number the chapter
// shows (each hop round the dial, both public numbers, the shared secret, Varga's search) comes
// from here. Target is ES2017, so BigInt constants are built with BigInt() rather than literals.
import { derive, fromBigInt } from "./plan-line";

// ---- The toy clock ----

export type Clock = { p: number; g: number };

// 23 hours on the dial. 5 is a generator: its powers visit every hour from 1 to 22 exactly once.
export const CLOCK: Clock = { p: 23, g: 5 };

// The crew's toy secrets: the Architect picks a, the Insider picks b. Neither is ever sent.
export const TOY = { a: 6, b: 13 } as const;

// Always in 0 … p − 1, also for negative input
export const mod = (n: number, p: number) => ((n % p) + p) % p;

// One sum or product on the clock: the plain result, how many times it went round, where it lands
export const wrap = (raw: number, p: number) => ({ raw, laps: Math.floor(raw / p), value: mod(raw, p) });
export const addMod = (x: number, y: number, p: number) => wrap(x + y, p);
export const mulMod = (x: number, y: number, p: number) => wrap(x * y, p);

// gᵏ mod p by repeated multiplication, small numbers only (exact while p² < 2⁵³)
export const powMod = (g: number, k: number, p: number) => {
    let r = 1 % p;
    for (let i = 0; i < k; i++) r = (r * g) % p;
    return r;
};

// Each hop: k, gᵏ⁻¹ · g before wrapping, and gᵏ mod p. hops[0] is k = 1.
export type Hop = { k: number; from: number; raw: number; value: number };
export const powers = (g: number, p: number, n = p - 1): Hop[] => {
    const out: Hop[] = [];
    let from = 1;
    for (let k = 1; k <= n; k++) {
        const raw = from * g;
        const value = raw % p;
        out.push({ k, from, raw, value });
        from = value;
    }
    return out;
};

// Smallest k > 0 with gᵏ ≡ 1: the number of hours g's hops visit before they repeat
export const order = (g: number, p: number) => {
    let r = g % p;
    for (let k = 1; k <= p; k++) {
        if (r === 1) return k;
        r = (r * g) % p;
    }
    return 0;
};
export const isGenerator = (g: number, p: number) => order(g, p) === p - 1;

// One Diffie–Hellman exchange on a small clock, with both sides' working
export const exchange = ({ p, g }: Clock, a: number, b: number) => {
    const A = powMod(g, a, p);
    const B = powMod(g, b, p);
    return {
        p, g, a, b, A, B,
        // The Architect raises what the Insider sent to his own secret, and vice versa
        architect: powMod(B, a, p),
        insider: powMod(A, b, p),
        // Both are g^(ab): exponents live on a clock of p − 1, because g^(p−1) = 1
        exponent: mod(a * b, p - 1),
    };
};
export const toyExchange = () => exchange(CLOCK, TOY.a, TOY.b);

// The only general way back on a small clock: try k = 1, 2, 3 … until gᵏ = h.
// Returns every try so the figure can show the search; found is null if h isn't a power of g.
export const discreteLog = (g: number, h: number, p: number) => {
    const tries: { k: number; value: number }[] = [];
    let r = 1;
    for (let k = 1; k < p; k++) {
        r = (r * g) % p;
        tries.push({ k, value: r });
        if (r === h) return { found: k, tries };
    }
    return { found: null, tries };
};

// ---- Real size ----

const ONE = BigInt(1);
const TWO = BigInt(2);
const ZERO = BigInt(0);

// Square-and-multiply: one squaring per bit of the exponent, a multiplication for each 1 bit
export const modPow = (base: bigint, exp: bigint, m: bigint) => {
    let r = ONE % m;
    let b = ((base % m) + m) % m;
    let e = exp;
    while (e > ZERO) {
        if ((e & ONE) === ONE) r = (r * b) % m;
        b = (b * b) % m;
        e >>= ONE;
    }
    return r;
};

// How many multiplications square-and-multiply needs for an exponent (squarings + 1 bits)
export const ladderCost = (exp: bigint) => {
    const bits = exp.toString(2);
    return { bits: bits.length, squarings: bits.length, multiplies: bits.split("").filter((c) => c === "1").length };
};

// RFC 3526 §3, the 2048-bit MODP group ("group 14"): p = 2²⁰⁴⁸ − 2¹⁹⁸⁴ − 1 + 2⁶⁴·(⌊2¹⁹¹⁸·π⌋ + 124476), g = 2
export const MODP_2048_HEX =
    "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD" +
    "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED" +
    "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F" +
    "83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B" +
    "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510" +
    "15728E5A8AACAA68FFFFFFFFFFFFFFFF";
export const MODP_2048: { p: bigint; g: bigint } = { p: BigInt("0x" + MODP_2048_HEX), g: TWO };

export const bitLength = (n: bigint) => n.toString(2).length;
export const byteLength = (n: bigint) => Math.ceil(bitLength(n) / 8);
export const digits = (n: bigint) => n.toString(10).length;

// Fixed 256-bit secrets so every reader sees the same numbers. (Never derive real secrets from labels.)
const secret = (label: string) => BigInt("0x" + Array.from(derive(label, 32), (b) => b.toString(16).padStart(2, "0")).join(""));
export const REAL_A = secret("chapter-06/architect-exponent");
export const REAL_B = secret("chapter-06/insider-exponent");

// The same exchange at real size: 256-byte public numbers, a 256-byte shared secret
export const realExchange = (a = REAL_A, b = REAL_B, { p, g } = MODP_2048) => {
    const A = modPow(g, a, p);
    const B = modPow(g, b, p);
    const architect = modPow(B, a, p);
    const insider = modPow(A, b, p);
    const len = byteLength(p);
    return {
        p, g, a, b, A, B, architect, insider,
        bytes: { p: fromBigInt(p, len), A: fromBigInt(A, len), B: fromBigInt(B, len), shared: fromBigInt(architect, len) },
    };
};

// What it costs Varga, in powers of two. Trying every exponent: as many tries as there are
// secrets (2²⁵⁶ for a 256-bit one). The best known shortcut for this kind of group, the number field
// sieve, is far faster, which is why p has to be so big: 2048 bits buys about 2¹¹² (NIST SP 800-57, table 2).
export const DLOG_COST = {
    toy: { tries: CLOCK.p - 1 },
    real: { bruteForceBits: 256, sieveBits: 112, keyBytes: 256 },
    // The same 2¹¹²-ish strength on a curve takes 32-byte keys, with no sieve to help: about 2¹²⁶ steps (→ chapter 07)
    curve: { bits: 126, keyBytes: 32 },
} as const;
