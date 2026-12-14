import { describe, expect, test } from "bun:test";
import { gcm } from "@noble/ciphers/aes.js";
import { bytesToHex, hexToBytes } from "@noble/ciphers/utils.js";
import { encryptBlock } from "./aes";
import { driverCipher } from "./aes-demo";
import { gcmOpen, gcmSeal, gcmTag, gfMul, ghash, hPower, lengthBlock, tagShift, xor16 } from "./gcm";
import { DRIVER_IV, DRIVER_LINE, REROUTE_LINE, delta, forgery, oneBitFlip, openDriver, reroute, sealDriver } from "./integrity-demo";
import { ARCHITECT_PRIVATE, NONCE, PLAINTEXT, messageKey, sealExhibit7 } from "./exhibit7";
import { decode, derive, encode } from "./plan-line";

const h = (s: string) => hexToBytes(s.replace(/\s/g, ""));

describe("GF(2¹²⁸)", () => {
    test("the block 80 00 … 00 is 1", () => {
        const one = new Uint8Array(16);
        one[0] = 0x80;
        const y = derive("test/gf", 16);
        expect(gfMul(one, y)).toEqual(y);
        expect(gfMul(y, one)).toEqual(y);
    });

    test("multiplication commutes and distributes over XOR", () => {
        const a = derive("test/a", 16), b = derive("test/b", 16), c = derive("test/c", 16);
        expect(gfMul(a, b)).toEqual(gfMul(b, a));
        expect(gfMul(a, xor16(b, c))).toEqual(xor16(gfMul(a, b), gfMul(a, c)));
        expect(hPower(a, 3)).toEqual(gfMul(gfMul(a, a), a));
    });

    test("length block is two 64-bit bit counts", () => {
        expect(bytesToHex(lengthBlock(20, 60))).toBe("00000000000000a000000000000001e0");
    });
});

describe("AES-GCM by hand", () => {
    // The GCM spec (McGrew & Viega), test cases 13, 14 and 16: AES-256
    test("test case 13: empty message", () => {
        const s = gcmSeal(new Uint8Array(32), new Uint8Array(12), new Uint8Array(0));
        expect(bytesToHex(s.h)).toBe("dc95c078a2408989ad48a21492842087");
        expect(bytesToHex(s.tag)).toBe("530f8afbc74536b9a963b4f1c4cb738b");
    });

    test("test case 14: one zero block", () => {
        const s = gcmSeal(new Uint8Array(32), new Uint8Array(12), new Uint8Array(16));
        expect(bytesToHex(s.ciphertext)).toBe("cea7403d4d606b6e074ec5d3baf39d18");
        expect(bytesToHex(s.tag)).toBe("d0d1c8a799996bf0265b98b5d48ab919");
    });

    test("test case 16: with associated data", () => {
        const key = h("feffe9928665731c6d6a8f9467308308 feffe9928665731c6d6a8f9467308308");
        const iv = h("cafebabefacedbaddecaf888");
        const p = h(`d9313225f88406e5a55909c5aff5269a 86a7a9531534f7da2e4c303d8a318a72 1c3c0c95956809532fcf0e2449a6b525 b16aedf5aa0de657ba637b39`);
        const aad = h("feedfacedeadbeeffeedfacedeadbeef abaddad2");
        const s = gcmSeal(key, iv, p, aad);
        expect(bytesToHex(s.ciphertext)).toBe(
            "522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662",
        );
        expect(bytesToHex(s.tag)).toBe("76fc6ece0f4e1768cddf8853bb2d551b");
    });

    test("matches @noble/ciphers on the Driver's line and on Exhibit 7", () => {
        const key = derive("chapter-02/key", 32);
        const s = sealDriver();
        const ref = gcm(key, DRIVER_IV).encrypt(encode(DRIVER_LINE));
        expect(bytesToHex(s.ciphertext) + bytesToHex(s.tag)).toBe(bytesToHex(ref));

        const ex = gcmSeal(messageKey(), NONCE, encode(PLAINTEXT));
        expect(bytesToHex(ex.ciphertext) + bytesToHex(ex.tag)).toBe(bytesToHex(sealExhibit7()));
        expect(ARCHITECT_PRIVATE.length).toBe(32);
    });

    test("H is AES of zero and the tag is GHASH ⊕ AES(J₀)", () => {
        const key = derive("chapter-02/key", 32);
        const s = sealDriver();
        expect(s.h).toEqual(encryptBlock(key, new Uint8Array(16)));
        expect(s.trace.map((t) => t.kind)).toEqual(["cipher", "length"]);
        expect(bytesToHex(xor16(ghash(s.h, new Uint8Array(0), s.ciphertext), s.mask))).toBe(bytesToHex(s.tag));
        expect(bytesToHex(gcmTag(key, DRIVER_IV, s.ciphertext))).toBe(bytesToHex(s.tag));
    });
});

describe("chapter 05: tampering", () => {
    test("chapter 04's CTR ciphertext is exactly GCM's", () => {
        expect(sealDriver().ciphertext).toEqual(driverCipher());
    });

    test("CTR is malleable: c ⊕ Δ decrypts to m ⊕ Δ", () => {
        const { ciphertext } = sealDriver();
        const key = derive("chapter-02/key", 32);
        const tag = gcmTag(key, DRIVER_IV, oneBitFlip(ciphertext)); // pretend there's no tag check
        expect(decode(openDriver(oneBitFlip(ciphertext), tag)!)).toBe("EXIT OORTH");
        expect(Array.from(delta())).toEqual([0, 0, 0, 0, 0, 0x1d, 0, 0x07, 0, 0]);
        const forged = reroute(ciphertext);
        expect(decode(openDriver(forged, gcmTag(key, DRIVER_IV, forged))!)).toBe(REROUTE_LINE);
    });

    test("the honest message opens, the tampered one is rejected", () => {
        const s = sealDriver();
        expect(decode(openDriver(s.ciphertext, s.tag)!)).toBe(DRIVER_LINE);
        expect(openDriver(reroute(s.ciphertext), s.tag)).toBeNull();
        expect(openDriver(oneBitFlip(s.ciphertext), s.tag)).toBeNull();
        const badTag = s.tag.slice();
        badTag[15] ^= 1;
        expect(openDriver(s.ciphertext, badTag)).toBeNull();
        expect(() => gcm(derive("chapter-02/key", 32), DRIVER_IV).decrypt(new Uint8Array([...reroute(s.ciphertext), ...s.tag]))).toThrow();
    });

    test("the tag moves by Δ·H², which needs the key", () => {
        const f = forgery();
        expect(xor16(gcmTag(derive("chapter-02/key", 32), DRIVER_IV, reroute(f.ciphertext)), f.tag)).toEqual(f.shift);
        expect(decode(openDriver(reroute(f.ciphertext), f.forgedTag)!)).toBe(REROUTE_LINE);
        expect(tagShift(f.h, delta())).toEqual(gfMul(h("00000000001d00070000000000000000"), f.h2));
    });
});
