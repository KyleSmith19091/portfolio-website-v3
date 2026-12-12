import { describe, expect, test } from "bun:test";
import {
    LINE_KEY, PLAN_LINE, VARGA_GUESS, bin, decode, decryptLine, encode, encryptLine, fromBigInt, glyphs, hex, nibbles, padPage, toBigInt,
} from "./plan-line";

describe("plan line", () => {
    test("UTF-8 of the plan line is one byte per character", () => {
        const bytes = encode(PLAN_LINE);
        expect(bytes.length).toBe(17);
        expect(Array.from(bytes.slice(0, 5))).toEqual([86, 65, 85, 76, 84]); // V A U L T
        expect(bytes[5]).toBe(32); // space
        expect(glyphs(PLAN_LINE).every((g) => g.bytes.length === 1)).toBe(true);
    });

    test("characters outside ASCII take more bytes", () => {
        expect(glyphs("é")[0].bytes.map(hex)).toEqual(["c3", "a9"]);
        expect(glyphs("🖼")[0].bytes.length).toBe(4);
    });

    test("hex, nibbles and bits agree", () => {
        expect(hex(86)).toBe("56");
        expect(bin(86)).toBe("01010110");
        expect(nibbles(86)).toEqual({ hi: 5, lo: 6, hiBits: "0101", loBits: "0110" });
        expect(hex(0xd7)).toBe("d7");
        expect(bin(0xd7)).toBe("11010111");
        for (let b = 0; b < 256; b++) {
            const n = nibbles(b);
            expect(n.hi * 16 + n.lo).toBe(b);
            expect(n.hiBits + n.loBits).toBe(bin(b));
            expect(parseInt(hex(b), 16)).toBe(b);
        }
    });

    test("the line is one number, and back", () => {
        const bytes = encode(PLAN_LINE);
        const n = toBigInt(bytes);
        expect(n.toString(16)).toBe(Array.from(bytes, hex).join(""));
        expect(n < BigInt(1) << BigInt(136)).toBe(true);
        expect(n.toString().length).toBe(41); // "forty-one digits" in the prose
        expect(decode(fromBigInt(n, bytes.length))).toBe(PLAN_LINE);
    });

    test("cipher keeps the length, round-trips with the key, garbles with a wrong one", () => {
        const c = encryptLine();
        expect(c.length).toBe(17);
        expect(c).not.toEqual(encode(PLAN_LINE));
        expect(decode(decryptLine(c, LINE_KEY))).toBe(PLAN_LINE);
        expect(decode(decryptLine(c, VARGA_GUESS))).not.toBe(PLAN_LINE);
        expect(encryptLine(VARGA_GUESS)).not.toEqual(c);
        expect(encryptLine()).toEqual(c); // same for every reader
    });

    test("pad pages are deterministic and any length", () => {
        expect(padPage(40)).toEqual(padPage(40));
        expect(padPage(40).slice(0, 17)).toEqual(padPage(17));
        expect(padPage(70).length).toBe(70);
    });
});
