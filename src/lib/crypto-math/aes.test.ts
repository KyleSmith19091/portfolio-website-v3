import { describe, expect, test } from "bun:test";
import { ctr, ecb } from "@noble/ciphers/aes.js";
import { hexToBytes, bytesToHex } from "@noble/ciphers/utils.js";
import {
    INV_SBOX, SBOX, addRoundKey, affine, avalanche, bitDiff, counterBlock, ctrEncrypt, decryptBlock, ecbEncrypt, encryptBlock,
    expandKey, gfInverse, gmul, invMixColumns, invShiftRows, mixColumns, mixTerms, shiftRows, subBytes, traceBlock, xtime,
} from "./aes";
import {
    DRIVER_LINE, KEY, PLAN_BLOCK, blockMask, TWIN_BLOCK, distinctBlocks, driverCipher, driverKeystream, floorPlanImage, planAvalanche, planLineCtr, planTrace,
} from "./aes-demo";
import { decode, encode, encryptLine } from "./plan-line";

const h = hexToBytes;
const x = (b: Uint8Array) => bytesToHex(b);

describe("GF(2⁸)", () => {
    test("xtime and multiplication (FIPS-197 §4.2)", () => {
        expect(xtime(0x57)).toBe(0xae);
        expect(xtime(0xae)).toBe(0x47);
        expect(gmul(0x57, 0x13)).toBe(0xfe);
        expect(gmul(0x57, 0x83)).toBe(0xc1);
    });

    test("every non-zero byte has an inverse", () => {
        for (let a = 1; a < 256; a++) expect(gmul(a, gfInverse(a))).toBe(1);
        expect(gfInverse(0)).toBe(0);
    });

    test("the S-box, built from inverse + affine, matches the published table", () => {
        expect(SBOX[0x00]).toBe(0x63);
        expect(SBOX[0x53]).toBe(0xed);
        expect(SBOX[0xff]).toBe(0x16);
        expect(affine(gfInverse(0x53))).toBe(0xed);
        expect(new Set(SBOX).size).toBe(256);
        for (let b = 0; b < 256; b++) expect(INV_SBOX[SBOX[b]]).toBe(b);
    });
});

describe("AES block", () => {
    test("FIPS-197 Appendix B: round 1, move by move", () => {
        const key = h("2b7e151628aed2a6abf7158809cf4f3c");
        const t = traceBlock(key, h("3243f6a8885a308d313198a2e0370734"));
        expect(x(t[1].state)).toBe("193de3bea0f4e22b9ac68d2ae9f84808");
        expect(x(t[2].state)).toBe("d42711aee0bf98f1b8b45de51e415230");
        expect(x(t[3].state)).toBe("d4bf5d30e0b452aeb84111f11e2798e5");
        expect(x(t[4].state)).toBe("046681e5e0cb199a48f8d37a2806264c");
        expect(x(t[t.length - 1].state)).toBe("3925841d02dc09fbdc118597196a0b32");
    });

    test("FIPS-197 Appendix C: AES-128 and AES-256", () => {
        const pt = h("00112233445566778899aabbccddeeff");
        expect(x(encryptBlock(h("000102030405060708090a0b0c0d0e0f"), pt))).toBe("69c4e0d86a7b0430d8cdb78070b4c55a");
        const k256 = h("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f");
        expect(x(encryptBlock(k256, pt))).toBe("8ea2b7ca516745bfeafc49904b496089");
        expect(expandKey(k256).length).toBe(15);
        expect(x(decryptBlock(k256, h("8ea2b7ca516745bfeafc49904b496089")))).toBe(x(pt));
    });

    test("each move undoes", () => {
        const s = Uint8Array.from({ length: 16 }, (_, i) => i * 17 + 3);
        expect(invShiftRows(shiftRows(s))).toEqual(s);
        expect(invMixColumns(mixColumns(s))).toEqual(s);
        expect(addRoundKey(addRoundKey(s, KEY.slice(0, 16)), KEY.slice(0, 16))).toEqual(s);
        expect(subBytes(s)[0]).toBe(SBOX[s[0]]);
    });

    test("mixTerms is the working of one MixColumns byte", () => {
        const s = h("d4bf5d30e0b452aeb84111f11e2798e5");
        const terms = mixTerms(s, 0, 0);
        expect(terms.map((t) => t.coef)).toEqual([2, 3, 1, 1]);
        expect(terms.reduce((a, t) => a ^ t.product, 0)).toBe(0x04);
    });

    test("matches @noble/ciphers on the crew's key", () => {
        for (let i = 0; i < 20; i++) {
            const block = Uint8Array.from({ length: 16 }, (_, j) => (i * 31 + j * 7) & 0xff);
            expect(encryptBlock(KEY, block)).toEqual(ecb(KEY, { disablePadding: true }).encrypt(block));
        }
    });
});

describe("chapter 04", () => {
    test("the plan's first block goes through 14 rounds", () => {
        expect(decode(PLAN_BLOCK)).toBe("VAULT OPENS 02:1");
        const t = planTrace();
        expect(t.filter((s) => s.op === "mix").length).toBe(13);
        expect(t[t.length - 1].round).toBe(14);
        expect(decryptBlock(KEY, t[t.length - 1].state)).toEqual(PLAN_BLOCK);
    });

    test("avalanche: one bit in, about half out", () => {
        expect(decode(TWIN_BLOCK)).toBe("WAULT OPENS 02:1");
        const d = planAvalanche();
        expect(d[0]).toBe(1);
        expect(d[1]).toBeLessThanOrEqual(32); // one column after MixColumns
        expect(d[d.length - 1]).toBeGreaterThan(40);
        expect(d[d.length - 1]).toBeLessThan(88);
        expect(avalanche(KEY, PLAN_BLOCK, PLAN_BLOCK).every((n) => n === 0)).toBe(true);
        expect(bitDiff(new Uint8Array([0xff]), new Uint8Array([0x0f]))).toBe(4);
    });

    test("chapter 02's cipher box was AES-256-CTR", () => {
        expect(planLineCtr()).toEqual(encryptLine());
    });

    test("CTR matches @noble/ciphers, including a carry across bytes", () => {
        const nonce = h("000000000000000000000000000000fe");
        expect(x(counterBlock(nonce, 3))).toBe("00000000000000000000000000000101");
        const data = Uint8Array.from({ length: 100 }, (_, i) => i);
        expect(ctrEncrypt(KEY, nonce, data)).toEqual(ctr(KEY, nonce).encrypt(data));
    });

    test("ECB leaks the floor plan's repeats; CTR doesn't", () => {
        const img = floorPlanImage();
        expect(img.pixels.length).toBe(128 * 80 * 4);
        expect(img.blocks).toBe(2560);
        expect(img.ecb).toEqual(ecb(KEY, { disablePadding: true }).encrypt(img.pixels));
        const plain = distinctBlocks(img.pixels);
        expect(plain).toBeLessThan(40);
        expect(distinctBlocks(img.ecb)).toBe(plain);
        expect(distinctBlocks(img.ctr)).toBe(img.blocks);
        expect(ecbEncrypt(KEY, img.pixels.slice(0, 32))).toEqual(img.ecb.slice(0, 32));
        // Varga's mask from the ciphertext equals the mask from the plaintext: ECB preserved the pattern
        expect(blockMask(img.ecb, 128, 80).bits).toEqual(blockMask(img.pixels, 128, 80).bits);
        const inked = blockMask(img.ecb, 128, 80).bits.reduce((n, b) => n + b, 0);
        expect(inked).toBeGreaterThan(0);
        expect(inked % 4).toBe(0); // whole blocks of four pixels
    });

    test("the Driver's line: plaintext ⊕ keystream", () => {
        const c = driverCipher();
        expect(c.length).toBe(DRIVER_LINE.length);
        expect(decode(c.map((b, i) => b ^ driverKeystream()[i]))).toBe(DRIVER_LINE);
        expect(c).not.toEqual(encode(DRIVER_LINE));
    });
});

describe("mulTrace", () => {
    test("long multiplication on bits matches gmul, and a byte times its inverse is 01", async () => {
        const { mulTrace, gmul, gfInverse } = await import("./aes");
        for (let a = 0; a < 256; a++) {
            for (const b of [1, 2, 3, 0x53, 0xca, 0xff, a]) expect(mulTrace(a, b).result).toBe(gmul(a, b));
            if (a) expect(mulTrace(a, gfInverse(a)).result).toBe(1);
        }
    });
});
