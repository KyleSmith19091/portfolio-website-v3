// Chapter 05: the exchange, and the curve behind X25519.
//
// One small real curve, y² = x³ − x + 1, carries every picture in the chapter. It has whole-number points
// that make the worked examples checkable by hand: the chord through (−1, 1) and (0, 1), the tangent at
// (1, 1), and the multiples of P = (1, 1). The real exchange uses the crew's X25519 keys from curve-demo.
import { Curve, RPoint, add, addSteps, isSingular, rhs } from "./curve-real";
import { fPoints } from "./curve-field";
import { crew } from "./curve-demo";

export const CURVE: Curve = { a: -1, b: 1 };

// A point to check by hand, and its mirror image
export const CHECK = { x: 1, y: 1 };

// Chord: P + Q through the flat line y = 1
export const CHORD = { P: { x: -1, y: 1 }, Q: { x: 0, y: 1 } };
export const chord = () => addSteps(CURVE, CHORD.P, CHORD.Q);

// Tangent: doubling P = (1, 1) along the line y = x
export const BASE = { x: 1, y: 1 };
export const tangent = () => addSteps(CURVE, BASE, BASE);

// nP for n = 1…count (nulls would be the point at infinity; none occur for P = (1, 1) this early)
export const multiples = (P: RPoint = BASE, count = 8, c: Curve = CURVE) => {
    const out: RPoint[] = [P];
    for (let n = 2; n <= count; n++) out.push(add(c, out[n - 2], P));
    return out;
};

// nP = (n − 1)P + P with every intermediate, for the multiplication figure
export const multiplyStep = (n: number, P: RPoint = BASE, c: Curve = CURVE) => {
    const all = multiples(P, n, c);
    if (n === 1) return { n, prev: null, result: all[0], step: null };
    return { n, prev: all[n - 2], result: all[n - 1], step: addSteps(c, all[n - 2], P) };
};

// Slope of the line through two points (or the tangent at one), for drawing
export const slope = (step: ReturnType<typeof addSteps>) => (step.kind === "chord" || step.kind === "tangent" ? step.lambda : null);

// The curve explorer: is this choice of a and b allowed?
export const curveInfo = (a: number, b: number) => {
    const c = { a, b };
    const d = 4 * a ** 3 + 27 * b ** 2;
    return { singular: isSingular(c) || Math.abs(d) < 1e-9, d, rhsAt: (x: number) => rhs(c, x) };
};

// The same curve with whole numbers wrapping at a small prime: a scatter of points
export const WRAP_P = 31;
export const wrapped = () => fPoints({ a: -1, b: 1, p: WRAP_P });

// The crew's real exchange (hand-written ladder, checked against @noble/curves in curve.test.ts)
export const exchange = () => {
    const c = crew();
    return {
        a: c.architect.secret,
        b: c.insider.secret,
        A: c.architect.public,
        B: c.insider.public,
        aB: c.shared.architect,
        bA: c.shared.insider,
    };
};
