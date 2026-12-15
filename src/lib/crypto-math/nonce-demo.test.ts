import { describe, expect, test } from "bun:test";
import { gcm } from "@noble/ciphers/aes.js";
import { escapeRoute, floorPlan, toBytes } from "./blueprint";
import { xor } from "./otp";
import { KEY, NONCE_1, counterInput, drawings, keystream, planLine, seal } from "./nonce-demo";
import { PLAN_LINE, encode } from "./plan-line";

describe("counter mode", () => {
    test("the counter block is the nonce, then the counter", () => {
        const b = counterInput(NONCE_1, 2);
        expect(Array.from(b.slice(0, 12))).toEqual(Array.from(NONCE_1));
        expect(Array.from(b.slice(12))).toEqual([0, 0, 0, 2]);
    });

    test("matches a real AES-GCM implementation's ciphertext (GCM's CTR starts at counter 2)", () => {
        const m = encode(PLAN_LINE);
        const real = gcm(KEY, NONCE_1).encrypt(m).slice(0, m.length);
        const ours = xor(m, keystream(NONCE_1, m.length + 32).slice(32));
        expect(Array.from(ours)).toEqual(Array.from(real));
    });

    test("decrypting is the same XOR", () => {
        const { m, c } = planLine();
        expect(Array.from(seal(c, NONCE_1))).toEqual(Array.from(m));
    });
});

describe("Varga's trick against CTR", () => {
    test("different nonces: no drawing, no silhouette", () => {
        const d = drawings();
        // About 1 in 256 bytes cancel by chance, nowhere near the 575 equal bytes of chapter 03
        expect(d.zeroBytes).toBeLessThan(20);
        const ones = d.overlay.bits.reduce((n, b) => n + b, 0);
        expect(ones / d.overlay.bits.length).toBeGreaterThan(0.45);
        expect(ones / d.overlay.bits.length).toBeLessThan(0.55);
    });

    test("a reused nonce: the keystream cancels and both drawings come back", () => {
        const d = drawings();
        const expected = xor(toBytes(floorPlan()), toBytes(escapeRoute()));
        expect(Array.from(toBytes(d.overlayReused))).toEqual(Array.from(expected));
    });

});

