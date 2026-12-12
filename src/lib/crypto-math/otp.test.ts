import { describe, expect, test } from "bun:test";
import { BOOK_PAGES, DECOY_LINE, PAGE_1, PLAN_BYTES, bitAt, bookUsage, flipBit, otpCipher, pageBits, pageFor, xor } from "./otp";
import { PLAN_LINE, decode, encode, padPage } from "./plan-line";
import {
    BLUEPRINT_H, BLUEPRINT_W, blueprintBytes, blueprintPage, count, escapeRoute, floorPlan, fromBytes, toBytes, xorBitmap, xorBitmaps,
} from "./blueprint";

describe("one-time pad", () => {
    test("xor is bitwise and needs equal lengths", () => {
        expect(xor([0b0101_0110], [0b1100_0011])[0]).toBe(0b1001_0101);
        expect(() => xor([1, 2], [1])).toThrow();
    });

    test("bits and flips", () => {
        expect([0, 1, 2, 3, 4, 5, 6, 7].map((k) => bitAt(0b0101_0110, k)).join("")).toBe("01010110");
        const b = new Uint8Array([0b0101_0110]);
        expect(flipBit(b, 0, 0)[0]).toBe(0b1101_0110);
        expect(flipBit(b, 0, 7)[0]).toBe(0b0101_0111);
        expect(b[0]).toBe(0b0101_0110); // copy, not in place
    });

    test("decrypting is the same operation: (m ⊕ k) ⊕ k = m", () => {
        const c = otpCipher();
        expect(c.length).toBe(17);
        expect(c).not.toEqual(PLAN_BYTES);
        expect(decode(xor(c, PAGE_1))).toBe(PLAN_LINE);
        expect(PAGE_1).toEqual(padPage(17)); // the page chapter 02 showed
    });

    test("a decoy page turns the same ciphertext into any other 17-character line", () => {
        const c = otpCipher();
        expect(DECOY_LINE.length).toBe(PLAN_LINE.length);
        const k2 = pageFor(DECOY_LINE, c);
        expect(decode(xor(c, k2))).toBe(DECOY_LINE);
        expect(k2).not.toEqual(PAGE_1);
        expect(pageFor(PLAN_LINE, c)).toEqual(PAGE_1);
        expect(pageBits(17)).toBe(136);
    });

    test("perfect secrecy on one byte: every (m, c) pair has exactly one page", () => {
        for (let m = 0; m < 256; m += 7) {
            for (let c = 0; c < 256; c += 5) {
                let pages = 0;
                for (let k = 0; k < 256; k++) if ((m ^ k) === c) pages++;
                expect(pages).toBe(1);
            }
        }
    });

    test("the two-time pad: c₁ ⊕ c₂ = m₁ ⊕ m₂", () => {
        const m1 = encode("Loading bay, 02:14. Engine running.").slice(0, 31);
        const m2 = encode("Exit north, then the ring road.");
        const k = padPage(31);
        expect(xor(xor(m1, k), xor(m2, k))).toEqual(xor(m1, m2));
    });

    test("the notebook runs out", () => {
        const usage = bookUsage([
            { label: "a", bytes: 17 },
            { label: "b", bytes: 1280 },
            { label: "c", bytes: 10 * 1024 },
            { label: "d", bytes: 2_000_000 },
        ]);
        expect(usage.map((u) => u.pages)).toEqual([1, 2, 10, 1954]);
        expect(usage.map((u) => u.first)).toEqual([0, 1, 3, 13]);
        expect(usage[3].got).toBe(BOOK_PAGES - 13);
        expect(usage[3].short).toBe(1954 - (BOOK_PAGES - 13));
        expect(usage.slice(0, 3).every((u) => u.short === 0)).toBe(true);
    });
});

describe("blueprints", () => {
    test("pack and unpack", () => {
        const plan = floorPlan();
        expect(plan.bits.length).toBe(BLUEPRINT_W * BLUEPRINT_H);
        const bytes = toBytes(plan);
        expect(bytes.length).toBe(blueprintBytes);
        expect(fromBytes(bytes, BLUEPRINT_W, BLUEPRINT_H).bits).toEqual(plan.bits);
    });

    test("drawings are mostly paper, their encryptions are noise", () => {
        const page = blueprintPage();
        for (const bm of [floorPlan(), escapeRoute()]) {
            expect(count(bm) / bm.bits.length).toBeLessThan(0.25);
            const share = count(xorBitmap(bm, page)) / bm.bits.length;
            expect(share).toBeGreaterThan(0.45);
            expect(share).toBeLessThan(0.55);
        }
    });

    test("reusing the page: the two ciphertexts XOR to the two drawings", () => {
        const page = blueprintPage();
        const c1 = xorBitmap(floorPlan(), page);
        const c2 = xorBitmap(escapeRoute(), page);
        expect(xorBitmaps(c1, c2).bits).toEqual(xorBitmaps(floorPlan(), escapeRoute()).bits);
        expect(xorBitmap(c1, page).bits).toEqual(floorPlan().bits);
    });
});
