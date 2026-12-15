import { describe, expect, test } from "bun:test";
import { x25519 } from "@noble/curves/ed25519.js";
import { onCurve } from "./curve-real";
import { CHECK, CHORD, CURVE, chord, curveInfo, exchange, tangent, wrapped, WRAP_P } from "./x25519-demo";

const close = (p: { x: number; y: number } | null, x: number, y: number) => {
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(x, 9);
    expect(p!.y).toBeCloseTo(y, 9);
};

describe("the worked examples quoted in the text", () => {
    test("(1, 1) and (1, −1) are on y² = x³ − x + 1", () => {
        expect(onCurve(CURVE, CHECK)).toBe(true);
        expect(onCurve(CURVE, { x: 1, y: -1 })).toBe(true);
        expect(onCurve(CURVE, CHORD.P) && onCurve(CURVE, CHORD.Q)).toBe(true);
    });

    test("chord: (−1, 1) + (0, 1) meets the curve again at (1, 1), so the sum is (1, −1)", () => {
        const s = chord();
        expect(s.kind).toBe("chord");
        if (s.kind !== "chord") return;
        expect(s.lambda).toBeCloseTo(0, 12);
        close(s.third, 1, 1);
        close(s.result, 1, -1);
    });

    test("tangent at (1, 1) is y = x, meets the curve at (−1, −1), so 2P = (−1, 1)", () => {
        const s = tangent();
        expect(s.kind).toBe("tangent");
        if (s.kind !== "tangent") return;
        expect(s.lambda).toBeCloseTo(1, 12);
        close(s.third, -1, -1);
        close(s.result, -1, 1);
    });

});

describe("curve explorer", () => {
    test("4a³ + 27b² = 0 is flagged", () => {
        expect(curveInfo(-3, 2).singular).toBe(true);
        expect(curveInfo(0, 0).singular).toBe(true);
        expect(curveInfo(-1, 1).singular).toBe(false);
    });
});

describe("wrapping and the real exchange", () => {
    test("the wrapped curve's points satisfy the equation mod p", () => {
        for (const { x, y } of wrapped()) expect((y * y) % WRAP_P).toBe((((x * x * x - x + 1) % WRAP_P) + WRAP_P) % WRAP_P);
    });

    test("a·B = b·A, and matches @noble/curves", () => {
        const e = exchange();
        expect(Array.from(e.aB)).toEqual(Array.from(e.bA));
        expect(Array.from(e.A)).toEqual(Array.from(x25519.getPublicKey(e.a)));
        expect(Array.from(e.aB)).toEqual(Array.from(x25519.getSharedSecret(e.a, e.B)));
    });
});
