import { describe, expect, test } from "bun:test";
import crypto from "node:crypto";
import {
    CLOCK, DLOG_COST, MODP_2048, MODP_2048_HEX, REAL_A, REAL_B, TOY, addMod, bitLength, byteLength, digits, discreteLog, exchange, isGenerator, ladderCost, mod, modPow,
    mulMod, order, powMod, powers, realExchange, toyExchange,
} from "./modular";
import { gcm } from "@noble/ciphers/aes.js";
import { FIRST_MESSAGE, FIRST_NONCE, firstContact } from "./key-exchange-demo";
import { messageKey } from "./exhibit7";
import { PIGMENTS, colourDistance, colourOf, combine, paintExchange, pot, samePaint } from "./paint";

const big = (n: number) => BigInt(n);
const hexOf = (b: Uint8Array) => Buffer.from(b).toString("hex");

describe("clock arithmetic", () => {
    test("sums and products wrap round the dial", () => {
        expect(mod(-1, 23)).toBe(22);
        expect(addMod(20, 5, 23)).toEqual({ raw: 25, laps: 1, value: 2 });
        expect(mulMod(4, 7, 23)).toEqual({ raw: 28, laps: 1, value: 5 });
    });

    test("powers of 5 mod 23 visit every hour once (5 is a generator)", () => {
        const hops = powers(CLOCK.g, CLOCK.p);
        expect(hops.map((h) => h.value)).toEqual([5, 2, 10, 4, 20, 8, 17, 16, 11, 9, 22, 18, 21, 13, 19, 3, 15, 6, 7, 12, 14, 1]);
        expect(new Set(hops.map((h) => h.value)).size).toBe(22);
        hops.forEach((h) => expect(h.value).toBe(powMod(5, h.k, 23)));
        expect(hops[5]).toEqual({ k: 6, from: 20, raw: 100, value: 8 });
        expect(isGenerator(5, 23)).toBe(true);
        expect(order(2, 23)).toBe(11); // 2 only reaches half the dial
        expect(isGenerator(2, 23)).toBe(false);
    });

    test("textbook Diffie–Hellman: p = 23, g = 5, a = 4, b = 3 gives A = 4, B = 10, s = 18", () => {
        const x = exchange(CLOCK, 4, 3);
        expect([x.A, x.B, x.architect, x.insider]).toEqual([4, 10, 18, 18]);
    });

    test("the crew's toy exchange agrees, and equals g^(ab mod p−1)", () => {
        const x = toyExchange();
        expect(TOY).toEqual({ a: 6, b: 13 });
        expect([x.A, x.B]).toEqual([8, 21]);
        expect(x.architect).toBe(18);
        expect(x.insider).toBe(18);
        expect(powMod(5, x.exponent, 23)).toBe(18);
        // Every pair of secrets agrees
        for (let a = 1; a < 22; a++) for (let b = 1; b < 22; b++) {
            const y = exchange(CLOCK, a, b);
            expect(y.architect).toBe(y.insider);
        }
    });

    test("Varga's brute-force search finds a in six tries, and b in thirteen", () => {
        const x = toyExchange();
        const sa = discreteLog(5, x.A, 23);
        expect(sa.found).toBe(6);
        expect(sa.tries.map((t) => t.value)).toEqual([5, 2, 10, 4, 20, 8]);
        expect(discreteLog(5, x.B, 23).found).toBe(13);
        expect(discreteLog(2, 5, 23).found).toBeNull(); // 5 is not a power of 2 mod 23
        expect(DLOG_COST.toy.tries).toBe(22);
    });
});

describe("real-size Diffie–Hellman (RFC 3526 group 14)", () => {
    test("square-and-multiply matches BigInt and Number on small values", () => {
        expect(modPow(big(5), big(6), big(23))).toBe(big(8));
        expect(modPow(big(3), big(200), big(1000003))).toBe(big(powMod(3, 200, 1000003)));
        expect(ladderCost(big(0b1011))).toEqual({ bits: 4, squarings: 4, multiplies: 3 });
    });

    test("the prime is node's modp14 and is 2048 bits / 617 digits", () => {
        const g = crypto.getDiffieHellman("modp14");
        expect(g.getPrime("hex").toUpperCase()).toBe(MODP_2048_HEX);
        expect(bitLength(MODP_2048.p)).toBe(2048);
        expect(byteLength(MODP_2048.p)).toBe(256);
        expect(digits(MODP_2048.p)).toBe(617);
    });

    test("both sides agree, and match OpenSSL's Diffie–Hellman", () => {
        const x = realExchange();
        expect(x.architect).toBe(x.insider);
        expect(x.bytes.A.length).toBe(256);
        expect(x.bytes.shared.length).toBe(256);
        expect(bitLength(REAL_A)).toBeLessThanOrEqual(256);

        const pad = (n: bigint) => Buffer.from(n.toString(16).padStart(64, "0"), "hex");
        const arc = crypto.createDiffieHellman(MODP_2048_HEX, "hex", "02", "hex");
        arc.setPrivateKey(pad(REAL_A));
        arc.generateKeys();
        const ins = crypto.createDiffieHellman(MODP_2048_HEX, "hex", "02", "hex");
        ins.setPrivateKey(pad(REAL_B));
        ins.generateKeys();
        expect(arc.getPublicKey("hex").padStart(512, "0")).toBe(hexOf(x.bytes.A));
        expect(ins.getPublicKey("hex").padStart(512, "0")).toBe(hexOf(x.bytes.B));
        expect(arc.computeSecret(ins.getPublicKey()).toString("hex").padStart(512, "0")).toBe(hexOf(x.bytes.shared));
    });
});

describe("paint mixing", () => {
    test("both sides end up with exactly the same paint; Varga doesn't", () => {
        const x = paintExchange();
        expect(samePaint(x.architectFinal, x.insiderFinal)).toBe(true);
        expect(colourOf(x.architectFinal)).toBe(colourOf(x.insiderFinal));
        expect(samePaint(x.varga, x.architectFinal)).toBe(false);
        expect(colourDistance(colourOf(x.varga), colourOf(x.architectFinal))).toBeGreaterThan(20);
        // Proportions, not amounts
        expect(samePaint(combine(pot("ochre", 2), pot("umber", 2)), x.insiderMix)).toBe(true);
    });

    test("a pigment on its own keeps its colour, and blue + yellow comes out green-ish", () => {
        expect(colourOf(pot("ochre"))).toBe(PIGMENTS.ochre.hex);
        const green = colourOf(paintExchange().architectMix);
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(green.slice(i, i + 2), 16));
        expect(g).toBeGreaterThan(r);
        expect(g).toBeGreaterThan(b);
    });
});

describe("first contact (Varga's log)", () => {
    test("two 32-byte public numbers, then real AES-GCM traffic under the key they make", () => {
        const c = firstContact();
        expect(c.architect.length).toBe(32);
        expect(c.insider.length).toBe(32);
        expect(c.traffic.length).toBe(FIRST_MESSAGE.length + 16);
        expect(new TextDecoder().decode(gcm(messageKey(), FIRST_NONCE).decrypt(c.traffic))).toBe(FIRST_MESSAGE);
    });
});
