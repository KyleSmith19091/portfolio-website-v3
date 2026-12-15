// Chapter 05's data: the curve the chapter draws, its toy version mod 17, and the crew's real X25519 exchange.
import { Curve, addSteps, rhs } from "./curve-real";
import { FieldCurve, fAdd } from "./curve-field";
import { ARCHITECT_PRIVATE, INSIDER_PRIVATE } from "./exhibit7";
import { BASE_U, clamp, clampedBits, encodeU, ladderTrace, x25519 } from "./ladder";

// ---- Over the reals ----

// One equation all the way through: y² = x³ + 2x + 2, first over the reals, then mod 17
export const REAL: Curve = { a: 2, b: 2 };

// The upper-branch point of the curve at x
export const pointAt = (c: Curve, x: number, sign: 1 | -1 = 1) => ({ x, y: sign * Math.sqrt(rhs(c, x)) });

// Spread out so the chord, −R and R are clearly separated; the tangent at T lands back inside the plot
export const CHORD = { P: pointAt(REAL, -0.7), Q: pointAt(REAL, 0) };
export const TANGENT = pointAt(REAL, 1);

export const doubling = () => addSteps(REAL, TANGENT, TANGENT);

// ---- Mod 17 (the textbook example: Paar & Pelzl, Understanding Cryptography, §9.2) ----

export const FIELD: FieldCurve = { a: 2, b: 2, p: 17 };
export const G = { x: 5, y: 1 };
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
