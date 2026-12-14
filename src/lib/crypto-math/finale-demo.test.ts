import { describe, expect, test } from "bun:test";
import { gcm } from "@noble/ciphers/aes.js";
import { PLAINTEXT } from "./exhibit7";
import { protocol } from "./finale-demo";

describe("the whole protocol", () => {
    test("both signatures check out", () => {
        const p = protocol();
        expect(p.exchange.okA && p.exchange.okB).toBe(true);
    });

    test("the sealed message is nonce-sealed AES-GCM under the hashed key: 100 bytes of message, 16 of tag", () => {
        const p = protocol();
        expect(p.ciphertext.length).toBe(100);
        expect(p.tag.length).toBe(16);
        expect(new TextDecoder().decode(gcm(p.key, p.nonce).decrypt(p.sealed))).toBe(PLAINTEXT);
    });
});
