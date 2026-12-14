// Chapter 07's data: the curve the chapter draws, its toy version mod 17, the crew's real X25519 exchange
// (the two 32-byte numbers Varga logged in chapter 06), and the HKDF step to Exhibit 7's key.
import { hkdf } from "@noble/hashes/hkdf.js";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";
import { Curve, addSteps, rhs } from "./curve-real";
import { FieldCurve, fAdd, fAddSteps, fPoints, inv, mod } from "./curve-field";
import { ARCHITECT_PRIVATE, INSIDER_PRIVATE } from "./exhibit7";
import { derive } from "./plan-line";
import { TOY } from "./modular";
import { BASE_U, ORDER, P, XZ, affine, clamp, clampedBits, encodeU, hopMultiply, ladderTrace, publicKey, toyLadder, x25519 } from "./ladder";

// ---- Over the reals ----

// One equation all the way through: y² = x³ + 2x + 2, first over the reals, then mod 17
export const REAL: Curve = { a: 2, b: 2 };

// The upper-branch point of the curve at x
export const pointAt = (c: Curve, x: number, sign: 1 | -1 = 1) => ({ x, y: sign * Math.sqrt(rhs(c, x)) });

// Spread out so the chord, −R and R are clearly separated; the tangent at T lands back inside the plot
export const CHORD = { P: pointAt(REAL, -0.7), Q: pointAt(REAL, 0) };
export const TANGENT = pointAt(REAL, 1);

export const chordSum = () => addSteps(REAL, CHORD.P, CHORD.Q);
export const doubling = () => addSteps(REAL, TANGENT, TANGENT);

// ---- Mod 17 (the textbook example: Paar & Pelzl, Understanding Cryptography, §9.2) ----

export const FIELD: FieldCurve = { a: 2, b: 2, p: 17 };
export const G = { x: 5, y: 1 };
// The pair the chapter adds first: 2G + 16G = 18G, with slope 8·4⁻¹ ≡ 8·13 ≡ 2
export const FIELD_ADD = { P: { x: 6, y: 3 }, Q: { x: 10, y: 11 } };

// The working for P + Q mod p with every intermediate value: the slope as numerator × inverse of denominator,
// and x_R, y_R before and after wrapping. null for P + (−P) = O.
export const fieldAddWorking = (Pt: { x: number; y: number }, Qt: { x: number; y: number }, c: FieldCurve = FIELD) => {
    const step = fAddSteps(c, Pt, Qt);
    if (step.kind !== "chord" && step.kind !== "tangent") return null;
    const tangent = step.kind === "tangent";
    const num = mod(tangent ? 3 * Pt.x * Pt.x + c.a : Qt.y - Pt.y, c.p);
    const den = mod(tangent ? 2 * Pt.y : Qt.x - Pt.x, c.p);
    const denInv = inv(den, c.p);
    const xRaw = step.lambda * step.lambda - Pt.x - Qt.x;
    const yRaw = step.lambda * (Pt.x - step.result.x) - Pt.y;
    return { ...step, tangent, num, den, denInv, product: num * denInv, xRaw, yRaw };
};

// Every point except O is a multiple of G: 18 points, then 19G = O
export const GROUP_ORDER = fPoints(FIELD).length + 1;

// [G, 2G, …, 18G]
export const hops = () => {
    const out: { k: number; x: number; y: number }[] = [];
    let R = G as { x: number; y: number } | null;
    for (let k = 1; R; k++) {
        out.push({ k, ...R });
        R = fAdd(FIELD, R, G);
    }
    return out;
};

// The toy secrets on the curve. The Architect keeps chapter 06's a = 6; the Insider's 13 would be 19 − 6, which
// makes B = −A (the mirror image, with the same x), so on the curve she picks b = 11. Both land on 66G = 9G.
export const CURVE_TOY = { a: TOY.a, b: 11 } as const;
export const toyCurveExchange = (a: number = CURVE_TOY.a, b: number = CURVE_TOY.b) => {
    const A = hopMultiply(FIELD, G, a)!;
    const B = hopMultiply(FIELD, G, b)!;
    const architect = toyLadder(FIELD, B, a).result!;
    const insider = toyLadder(FIELD, A, b).result!;
    const product = a * b;
    return { a, b, A, B, architect, insider, product, laps: Math.floor(product / GROUP_ORDER), k: product % GROUP_ORDER };
};

// Varga's search on the toy curve: hop G, 2G, 3G … until she lands on the target
export const curveSearch = (target: { x: number; y: number }) => {
    const tries: { k: number; x: number; y: number }[] = [];
    for (const h of hops()) {
        tries.push(h);
        if (h.x === target.x && h.y === target.y) return { found: h.k, tries };
    }
    return { found: null, tries };
};

// The ladder by hand, for the Insider's b = 11 = 1011 in binary
export const toyRungs = (k: number = CURVE_TOY.b) => toyLadder(FIELD, G, k);

// ---- Real size: Curve25519 ----

const TWO_252 = BigInt(2) ** BigInt(252);

export const CURVE25519 = {
    p: P,
    pLabel: "2²⁵⁵ − 19",
    order: ORDER,
    baseU: BASE_U,
    // Equation in Montgomery form
    a: 486662,
} as const;

// What it costs Varga. Hopping: about as many steps as points, 2²⁵². Pollard's rho (the best known attack on a
// well-chosen curve): about √(πℓ/4) ≈ 2¹²⁶ steps. The number field sieve has nothing to work with here.
export const attackCost = (stepsPerSecond = 1e18) => {
    const top = TWO_252;
    const orderBits = 252 + Math.log2(1 + Number(ORDER - top) / Number(top));
    const rhoBits = 0.5 * (Math.log2(Math.PI / 4) + orderBits);
    const seconds = 2 ** rhoBits / stepsPerSecond;
    const years = seconds / (365.25 * 24 * 3600);
    const universe = 1.38e10;
    return { orderBits, hopBits: Math.round(orderBits), rhoBits, rhoRounded: Math.round(rhoBits), stepsPerSecond, years, universeAges: years / universe };
};

// The crew's keys, computed with the hand-written ladder (the tests check it against @noble/curves)
export const crew = () => {
    const architect = clamp(ARCHITECT_PRIVATE);
    const insider = clamp(INSIDER_PRIVATE);
    const architectTrace = ladderTrace(architect.scalar, BASE_U);
    const insiderTrace = ladderTrace(insider.scalar, BASE_U);
    const architectPublic = encodeU(architectTrace.u);
    const insiderPublic = encodeU(insiderTrace.u);
    return {
        architect: { secret: ARCHITECT_PRIVATE, clamped: architect, changed: clampedBits(ARCHITECT_PRIVATE), trace: architectTrace, public: architectPublic },
        insider: { secret: INSIDER_PRIVATE, clamped: insider, public: insiderPublic },
        // Each side: own secret, the other's public number
        shared: { architect: x25519(ARCHITECT_PRIVATE, insiderPublic), insider: x25519(INSIDER_PRIVATE, architectPublic) },
    };
};

// The u-coordinate of the ladder's R0 after a rung, as 32 bytes (null while R0 is still O)
export const rungU = (r: { r0: XZ }) => {
    const u = affine(r.r0);
    return u === null ? null : encodeU(u);
};

// Three people need three exchanges, one per pair. The Driver's key is a fixed demo key like the others.
export const DRIVER_PRIVATE = derive("chapter-07/driver-private", 32);
export const pairwise = () => {
    const pub = { architect: publicKey(ARCHITECT_PRIVATE), insider: publicKey(INSIDER_PRIVATE), driver: publicKey(DRIVER_PRIVATE) };
    return {
        pub,
        architectInsider: [x25519(ARCHITECT_PRIVATE, pub.insider), x25519(INSIDER_PRIVATE, pub.architect)],
        architectDriver: [x25519(ARCHITECT_PRIVATE, pub.driver), x25519(DRIVER_PRIVATE, pub.architect)],
        insiderDriver: [x25519(INSIDER_PRIVATE, pub.driver), x25519(DRIVER_PRIVATE, pub.insider)],
    };
};

// Pairs a group of n people needs
export const pairsFor = (n: number) => (n * (n - 1)) / 2;

// ---- HKDF: one shared secret → the AES-256-GCM key (and as many others as needed) ----

export const EXHIBIT_INFO = "lantern-job/exhibit-7";

// RFC 5869 with SHA-256 and no salt. Extract: PRK = HMAC(0³², secret). Expand, one block for a 32-byte key:
// T(1) = HMAC(PRK, info ‖ 01).
export const hkdfTrace = (secret: Uint8Array, info = EXHIBIT_INFO) => {
    const salt = new Uint8Array(32);
    const prk = hmac(sha256, salt, secret);
    const infoBytes = utf8ToBytes(info);
    const okm = hmac(sha256, prk, Uint8Array.from([...infoBytes, 1]));
    return { salt, prk, info, infoBytes, okm, check: hkdf(sha256, secret, undefined, infoBytes, 32) };
};
