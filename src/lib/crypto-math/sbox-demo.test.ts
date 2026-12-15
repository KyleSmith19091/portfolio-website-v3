import { describe, expect, test } from "bun:test";
import { SBOX, gfInverse, gmul, mulTrace } from "./aes";
import { escapeRoute, floorPlan, toBytes } from "./blueprint";
import { xor } from "./otp";
import { differentialUniformity, fixedPoints, mixCopies, oppositePoints, recipe, sources, substituted, survivors, twoTime, unsub, withoutConstant, SHUFFLED, timesThree, V } from "./sbox-demo";

describe("two drawings, one key", () => {
    test("c1 ⊕ c2 = m1 ⊕ m2: the key cancels", () => {
        const t = twoTime();
        expect(Array.from(t.overlay.bits)).toEqual(Array.from(t.m1.bits.map((b, i) => b ^ t.m2.bits[i])));
    });
});

describe("the S-box version", () => {
    test("the overlay is no longer m1 ⊕ m2", () => {
        const s = substituted();
        const plain = xor(toBytes(floorPlan()), toBytes(escapeRoute()));
        const overlay = toBytes(s.overlay);
        expect(overlay.some((b, i) => b !== plain[i])).toBe(true);
    });

    test("bytes where the drawings agree still cancel (the silhouette)", () => {
        const s = substituted();
        const m1 = toBytes(floorPlan());
        const m2 = toBytes(escapeRoute());
        const overlay = toBytes(s.overlay);
        m1.forEach((b, i) => expect(overlay[i] === 0).toBe(b === m2[i]));
        expect(s.equalBytes).toBe(575);
        expect(s.totalBytes).toBe(1280);
    });
});

describe("worked numbers quoted in the text", () => {
    test("V → b1, via 87", () => {
        const r = recipe();
        expect(SBOX[0x56]).toBe(0xb1);
        expect(r.inv).toBe(0x87);
        expect(gmul(0x56, 0x87)).toBe(1);
        expect(r.rotations).toEqual([0x87, 0x0f, 0x1e, 0x3c, 0x78]);
        expect(r.rotations.reduce((a, b) => a ^ b) ^ r.constant).toBe(0xb1);
        expect(unsub(0xb1)).toBe(0x56);
    });

    test("multiplying is linear, inverting isn't", () => {
        expect(gmul(3, 0x56 ^ 0x41)).toBe(gmul(3, 0x56) ^ gmul(3, 0x41));
        expect(gfInverse(0x56 ^ 0x41)).not.toBe(gfInverse(0x56) ^ gfInverse(0x41));
    });

    test("inversion fixes 0 and 1; the S-box fixes nothing; best pattern 4/256", () => {
        expect(fixedPoints(gfInverse)).toEqual([0, 1]);
        expect(fixedPoints((b) => SBOX[b])).toEqual([]);
        expect(differentialUniformity()).toBe(4);
        expect(new Set(SBOX).size).toBe(256);
    });
});

describe("56 × 87 by hand", () => {
    test("shifted copies XOR to 10 1010 1010 0010, three folds leave 1", () => {
        const t = mulTrace(0x56, 0x87);
        expect(t.shifts).toEqual([0, 1, 2, 7]);
        expect(t.product).toBe(0x2aa2);
        expect(t.reductions).toEqual([5, 3, 0]);
        expect(t.result).toBe(1);
    });

    test("brute force finds 87 on the 135th try", () => {
        const found = Array.from({ length: 255 }, (_, i) => i + 1).findIndex((c) => gmul(0x56, c) === 1);
        expect(found + 1).toBe(135);
        expect(found + 1).toBe(0x87);
    });
});

describe("the bit mixing", () => {
    test("odd numbers of copies keep all 256 outputs, even ones collide", () => {
        expect([1, 2, 3, 4, 5, 6].map(survivors)).toEqual([256, 128, 256, 32, 256, 128]);
        expect(mixCopies(0xff, 2)).toBe(0);
        expect(mixCopies(0xff, 5)).toBe(0xff);
    });

    test("each output bit = XOR of itself and the four to its right", () => {
        for (let i = 0; i < 8; i++) {
            const feeding = [0, 1, 2, 3, 4, 5, 6, 7].filter((j) => (mixCopies(1 << j, 5) >> i) & 1).sort();
            expect(feeding).toEqual([...sources(i)].sort());
        }
    });

    test("the constant removes the fixed points 00 and c5, and no byte lands on its opposite", () => {
        expect(fixedPoints(withoutConstant)).toEqual([0x00, 0xc5]);
        expect(withoutConstant(0x56)).toBe(0xd2);
        expect(0xd2 ^ 0x63).toBe(0xb1);
        expect(SBOX[0]).toBe(0x63);
        expect(fixedPoints((b) => SBOX[b])).toEqual([]);
        expect(oppositePoints((b) => SBOX[b])).toEqual([]);
    });
});

describe("ways to fill the table", () => {
    test("the shuffle and times-three both give every byte its own replacement", () => {
        expect(new Set(SHUFFLED).size).toBe(256);
        expect(new Set(Array.from({ length: 256 }, (_, b) => timesThree(b))).size).toBe(256);
    });
    test("times three keeps neighbours together", () => {
        expect([0x56, 0x57, 0x58].map(timesThree)).toEqual([0x02, 0x05, 0x08]);
    });
    test("V goes 56 → 87 → d2 → b1", () => {
        expect([gfInverse(V), withoutConstant(V), withoutConstant(V) ^ 0x63, SBOX[V]]).toEqual([0x87, 0xd2, 0xb1, 0xb1]);
    });
});
