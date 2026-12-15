import { describe, expect, test } from "bun:test";
import { x25519 as nobleX25519 } from "@noble/curves/ed25519.js";
import { hexToBytes } from "@noble/hashes/utils.js";
import { BASE_U, ORDER, P, clamp, clampedBits, decodeU, encodeU, finv, fmod, ladderTrace, x25519 } from "./ladder";
import { crew } from "./curve-demo";
import { architectPublic, insiderPublic, sharedSecret } from "./exhibit7";

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
const baseU = () => encodeU(BASE_U);
const publicKey = (secret: Uint8Array) => x25519(secret, baseU());

describe("Curve25519 by hand", () => {
    test("constants", () => {
        expect(P.toString()).toBe("57896044618658097711785492504343953926634992332820282019728792003956564819949");
        expect(ORDER.toString(16)).toBe("1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed");
        expect(fmod(finv(BigInt(9)) * BigInt(9))).toBe(BigInt(1));
    });

    test("RFC 7748 §5.2 test vectors", () => {
        const k1 = hexToBytes("a546e36bf0527c9d3b16154b82465edd62144c0ac1fc5a18506a2244ba449ac4");
        const u1 = hexToBytes("e6db6867583030db3594c1a424b15f7c726624ec26b3353b10a903a6d0ab1c4c");
        expect(hex(x25519(k1, u1))).toBe("c3da55379de9c6908e94ea4df28d084f32eccf03491c71f754b4075577a28552");
        const k2 = hexToBytes("4b66e9d4d1b4673c5ad22691957d6af5c11b6421e0ea01d42ca4169e7918ba0d");
        const u2 = hexToBytes("e5210f12786811d3f4b7959d0538ae2c31dbe7106fc03c3efc4cd549c715a493");
        expect(hex(x25519(k2, u2))).toBe("95cbde9476e8907d7aade45cb4b873f88b595a68799fa152e6f8f7647aac7957");
    });

    test("RFC 7748 §6.1: Alice and Bob", () => {
        const a = hexToBytes("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a");
        const b = hexToBytes("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb");
        expect(hex(publicKey(a))).toBe("8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a");
        expect(hex(publicKey(b))).toBe("de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f");
        expect(hex(x25519(a, publicKey(b)))).toBe("4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742");
    });

    test("matches @noble/curves for the crew and for random keys", () => {
        expect(hex(publicKey(crew().architect.secret))).toBe(hex(nobleX25519.getPublicKey(crew().architect.secret)));
        for (let i = 0; i < 5; i++) {
            const s = crypto.getRandomValues(new Uint8Array(32));
            const t = crypto.getRandomValues(new Uint8Array(32));
            expect(hex(publicKey(s))).toBe(hex(nobleX25519.getPublicKey(s)));
            expect(hex(x25519(s, nobleX25519.getPublicKey(t)))).toBe(hex(nobleX25519.getSharedSecret(s, nobleX25519.getPublicKey(t))));
        }
        expect(hex(baseU())).toBe("09" + "00".repeat(31));
    });

    test("clamping: low 3 bits cleared, bit 255 cleared, bit 254 set", () => {
        const c = clamp(new Uint8Array(32).fill(0xff));
        expect(c.bytes[0]).toBe(0xf8);
        expect(c.bytes[31]).toBe(0x7f);
        expect(clampedBits(new Uint8Array(32).fill(0xff))).toEqual([0, 1, 2, 255]);
        expect(clampedBits(new Uint8Array(32))).toEqual([254]);
        const k = crew().architect.clamped.scalar;
        expect(k >> BigInt(254)).toBe(BigInt(1));
        expect(k % BigInt(8)).toBe(BigInt(0));
    });

    test("small multiples by hand agree with hopping-style doubling", () => {
        const t = ladderTrace(BigInt(2), BASE_U, 2);
        // 2G from u = 9: u(2P) = (u² − 1)² / (4u(u² + Au + 1))
        const u = BASE_U;
        const num = fmod((u * u - BigInt(1)) ** BigInt(2));
        const den = fmod(BigInt(4) * u * (u * u + BigInt(486662) * u + BigInt(1)));
        expect(t.u).toBe(fmod(num * finv(den)));
        expect(decodeU(encodeU(t.u))).toBe(t.u);
    });

    test("the crew's keys, computed by hand, match @noble/curves", () => {
        const c = crew();
        expect(hex(c.architect.public)).toBe(hex(architectPublic()));
        expect(hex(c.insider.public)).toBe(hex(insiderPublic()));
        expect(hex(c.shared.architect)).toBe(hex(c.shared.insider));
        expect(hex(c.shared.architect)).toBe(hex(sharedSecret()));
    });
});
