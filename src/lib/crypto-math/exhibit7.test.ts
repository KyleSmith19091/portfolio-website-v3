import { describe, expect, test } from "bun:test";
import { x25519 } from "@noble/curves/ed25519.js";
import {
    ARCHITECT_PRIVATE, INSIDER_PRIVATE, PLAINTEXT, architectPublic, insiderPublic, messageKey, openExhibit7, sealExhibit7,
} from "./exhibit7";

describe("exhibit 7", () => {
    test("both sides of the handshake agree", () => {
        const a = x25519.getSharedSecret(ARCHITECT_PRIVATE, insiderPublic());
        const b = x25519.getSharedSecret(INSIDER_PRIVATE, architectPublic());
        expect(a).toEqual(b);
    });

    test("seals and opens", () => {
        const sealed = sealExhibit7();
        expect(sealed.length).toBe(new TextEncoder().encode(PLAINTEXT).length + 16);
        expect(openExhibit7(sealed)).toBe(PLAINTEXT);
    });

    test("is deterministic (same for every reader)", () => {
        expect(sealExhibit7()).toEqual(sealExhibit7());
    });

    test("a wrong key or a flipped bit is rejected", () => {
        const sealed = sealExhibit7();
        const wrong = messageKey().slice();
        wrong[0] ^= 1;
        expect(() => openExhibit7(sealed, wrong)).toThrow();
        const tampered = sealed.slice();
        tampered[3] ^= 0x80;
        expect(() => openExhibit7(tampered)).toThrow();
    });
});
