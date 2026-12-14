import { describe, expect, test } from "bun:test";
import { gcm } from "@noble/ciphers/aes.js";
import { escapeRoute, floorPlan, toBytes } from "./blueprint";
import { xor } from "./otp";
import { KEY, NONCE_1, NONCE_2, NONCE_SPACE, counterBlocks, counterInput, drawings, keystream, keystreamPictures, planLine, seal } from "./nonce-demo";
import { PLAN_LINE, encode } from "./plan-line";

describe("counter mode", () => {
    test("the counter block is the nonce, then the counter", () => {
        const b = counterInput(NONCE_1, 2);
        expect(Array.from(b.slice(0, 12))).toEqual(Array.from(NONCE_1));
        expect(Array.from(b.slice(12))).toEqual([0, 0, 0, 2]);
    });

    test("keystream is AES of successive counter blocks", () => {
        const ks = keystream(NONCE_1, 48);
        counterBlocks(NONCE_1, 3).forEach(({ i, output }) => expect(Array.from(ks.slice(16 * i, 16 * i + 16))).toEqual(Array.from(output)));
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

    test("nonces differ and 2^96 is about 79 billion billion billion", () => {
        expect(Array.from(NONCE_1)).not.toEqual(Array.from(NONCE_2));
        expect(Number(NONCE_SPACE) / 1e27).toBeCloseTo(79.2, 0);
    });
});

describe("repeats", () => {
    test("a stuck counter repeats the keystream every 16 bytes, so rows of the drawing leak", () => {
        const k = keystreamPictures();
        const stuck = toBytes(k.stuck);
        for (let i = 16; i < stuck.length; i++) expect(stuck[i]).toBe(stuck[i - 16]);
        // Two rows of the sealed drawing XOR to the same two rows of the plain drawing
        const sealed = toBytes(k.sealedStuck);
        const plain = toBytes(floorPlan());
        for (let i = 0; i < 16; i++) expect(sealed[i] ^ sealed[i + 16 * 40]).toBe(plain[i] ^ plain[i + 16 * 40]);
    });

    test("a counting keystream doesn't repeat block to block", () => {
        const ks = toBytes(keystreamPictures().counting);
        let same = 0;
        for (let i = 16; i < ks.length; i++) if (ks[i] === ks[i - 16]) same++;
        expect(same).toBeLessThan(20);
    });

    test("same nonce for both drawings: the overlay is m1 ⊕ m2", () => {
        const k = keystreamPictures();
        expect(Array.from(toBytes(k.overlay))).toEqual(Array.from(xor(toBytes(floorPlan()), toBytes(escapeRoute()))));
    });
});
