import { describe, expect, test } from "bun:test";
import { add, addSteps, cubicRoots, onCurve, rhs, sampleCurve, snapToCurve } from "./curve-real";
import { bestGenerator, fAdd, fAddSteps, fOnCurve, fPoints, inv, mod, multiples } from "./curve-field";

const real = { a: -1, b: 1 };
const pointAt = (x: number, sign = 1) => ({ x, y: sign * Math.sqrt(rhs(real, x)) });

describe("real curve", () => {
    test("sum of two points is on the curve", () => {
        const P = pointAt(-1), Q = pointAt(0.5);
        expect(onCurve(real, add(real, P, Q))).toBe(true);
    });

    test("doubling uses the tangent and stays on the curve", () => {
        const P = pointAt(1.2);
        const s = addSteps(real, P, P);
        expect(s.kind).toBe("tangent");
        expect(onCurve(real, s.result)).toBe(true);
    });

    test("P + (−P) = O", () => {
        const P = pointAt(0.7);
        expect(add(real, P, { x: P.x, y: -P.y })).toBeNull();
    });

    test("addition is associative (numerically)", () => {
        const P = pointAt(-1), Q = pointAt(0.3), R = pointAt(1.5, -1);
        const l = add(real, add(real, P, Q), R)!;
        const r = add(real, P, add(real, Q, R))!;
        expect(l.x).toBeCloseTo(r.x, 6);
        expect(l.y).toBeCloseTo(r.y, 6);
    });

    test("roots and sampling", () => {
        expect(cubicRoots({ a: -1, b: 0 }).map((r) => +r.toFixed(6))).toEqual([-1, 0, 1]);
        // y² = x³ − x has two pieces: an oval and an open branch
        expect(sampleCurve({ a: -1, b: 0 }, -2, 3).length).toBe(2);
        expect(sampleCurve(real, -2, 3).length).toBe(1);
    });

    test("snapping lands exactly on the curve", () => {
        const pieces = sampleCurve(real, -2, 3);
        const s = snapToCurve(pieces, real, 1, 2);
        expect(onCurve(real, s)).toBe(true);
        expect(s!.y).toBeGreaterThan(0);
    });
});

describe("field curve", () => {
    // Textbook example: y² = x³ + 2x + 2 over F_17, G = (5, 1) has prime order 19
    const c = { a: 2, b: 2, p: 17 };

    test("inverse", () => {
        for (let n = 1; n < 17; n++) expect(mod(n * inv(n, 17), 17)).toBe(1);
    });

    test("18 affine points (+ O = 19)", () => {
        expect(fPoints(c).length).toBe(18);
        fPoints(c).forEach((P) => expect(fOnCurve(c, P)).toBe(true));
    });

    test("2G = (6, 3) and G has order 19", () => {
        const G = { x: 5, y: 1 };
        expect(fAdd(c, G, G)).toEqual({ x: 6, y: 3 });
        expect(multiples(c, G).length + 1).toBe(19);
        expect(bestGenerator(c).order).toBe(19);
    });

    test("third point and result are reflections", () => {
        const s = fAddSteps(c, { x: 5, y: 1 }, { x: 6, y: 3 });
        if (s.kind !== "chord") throw new Error("expected chord");
        expect(mod(s.third.y + s.result.y, 17)).toBe(0);
        expect(fOnCurve(c, s.result)).toBe(true);
    });

    test("p = 97 generator", () => {
        const c97 = { a: 2, b: 2, p: 97 };
        const { order } = bestGenerator(c97);
        expect(order).toBe(fPoints(c97).length + 1); // cyclic group: some point generates everything
    });
});
