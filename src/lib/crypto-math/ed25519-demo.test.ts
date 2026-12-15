import { describe, expect, test } from "bun:test";
import { ed25519 } from "@noble/curves/ed25519.js";
import { encode } from "./plan-line";
import { ARCHITECT_SIGNING, MESSAGE, ORDER, VARGA_SIGNING, bitsDiffer, hashPair, keyOf, signTrace, signedExchange, vargaSwap, verifyTrace } from "./ed25519-demo";

const m = encode(MESSAGE);

describe("hand-written Ed25519", () => {
    test("signatures match @noble/curves byte for byte", () => {
        for (const key of [ARCHITECT_SIGNING, VARGA_SIGNING]) {
            const ours = signTrace(key, m).signature;
            expect(Array.from(ours)).toEqual(Array.from(ed25519.sign(m, key)));
        }
    });

    test("public key matches", () => {
        expect(Array.from(keyOf(ARCHITECT_SIGNING).PBytes)).toEqual(Array.from(ed25519.getPublicKey(ARCHITECT_SIGNING)));
    });

    test("S = r + h·s (mod the group size)", () => {
        const t = signTrace(ARCHITECT_SIGNING, m);
        expect(t.S).toBe((t.r + t.h * t.s) % ORDER);
    });

    test("verify: both sides equal for the real message, not for a changed one", () => {
        const t = signTrace(ARCHITECT_SIGNING, m);
        const ok = verifyTrace(t.PBytes, m, t.signature);
        expect(ok.valid).toBe(true);
        expect(Array.from(ok.lhs)).toEqual(Array.from(ok.rhs));
        const bad = verifyTrace(t.PBytes, encode("VAULT OPENS 02:11"), t.signature);
        expect(bad.valid).toBe(false);
        expect(ed25519.verify(t.signature, encode("VAULT OPENS 02:11"), t.PBytes)).toBe(false);
    });
});

describe("the story", () => {
    test("the Architect's signed X25519 key checks out", () => {
        const e = signedExchange();
        expect(e.check.valid).toBe(true);
        expect(ed25519.verify(e.signature, e.A, e.PBytes)).toBe(true);
    });

    test("Varga's swapped key, signed with her own key, fails against the Architect's public key", () => {
        expect(vargaSwap().check.valid).toBe(false);
    });

    test("one letter changes about half of the 512 hash bits", () => {
        const { a, b } = hashPair();
        const d = bitsDiffer(a, b);
        expect(d).toBeGreaterThan(200);
        expect(d).toBeLessThan(312);
    });
});
