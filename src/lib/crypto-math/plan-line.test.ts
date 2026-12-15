import { describe, expect, test } from "bun:test";
import { PLAN_LINE, encode, glyphs, hex, padPage } from "./plan-line";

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

    test("pad pages are deterministic and any length", () => {
        expect(padPage(40)).toEqual(padPage(40));
        expect(padPage(40).slice(0, 17)).toEqual(padPage(17));
        expect(padPage(70).length).toBe(70);
    });
});
