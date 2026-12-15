import { describe, expect, test } from "bun:test";
import { xor } from "./otp";
import { encode, padPage } from "./plan-line";
import { BLUEPRINT_H, BLUEPRINT_W, blueprintBytes, floorPlan, fromBytes, toBytes } from "./blueprint";

describe("one-time pad", () => {
    test("xor is bitwise and needs equal lengths", () => {
        expect(xor([0b0101_0110], [0b1100_0011])[0]).toBe(0b1001_0101);
        expect(() => xor([1, 2], [1])).toThrow();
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

});

describe("blueprints", () => {
    test("pack and unpack", () => {
        const plan = floorPlan();
        expect(plan.bits.length).toBe(BLUEPRINT_W * BLUEPRINT_H);
        const bytes = toBytes(plan);
        expect(bytes.length).toBe(blueprintBytes);
        expect(fromBytes(bytes, BLUEPRINT_W, BLUEPRINT_H).bits).toEqual(plan.bits);
    });

});
