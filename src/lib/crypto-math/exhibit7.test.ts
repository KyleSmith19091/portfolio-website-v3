import { describe, expect, test } from "bun:test";
import { x25519 } from "@noble/curves/ed25519.js";
import { ARCHITECT_PRIVATE, INSIDER_PRIVATE, architectPublic, insiderPublic, sealExhibit7 } from "./exhibit7";

describe("exhibit 7", () => {
    test("both sides of the handshake agree", () => {
        const a = x25519.getSharedSecret(ARCHITECT_PRIVATE, insiderPublic());
        const b = x25519.getSharedSecret(INSIDER_PRIVATE, architectPublic());
        expect(a).toEqual(b);
    });

    test("is deterministic (same for every reader)", () => {
        expect(sealExhibit7()).toEqual(sealExhibit7());
    });

});
