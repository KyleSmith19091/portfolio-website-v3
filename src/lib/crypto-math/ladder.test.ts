import { describe, expect, test } from "bun:test";
import { ed25519, x25519 as nobleX25519 } from "@noble/curves/ed25519.js";
import { hexToBytes } from "@noble/hashes/utils.js";
import { BASE_U, ORDER, P, affine, baseU, clamp, clampedBits, decodeU, encodeU, finv, fmod, ladderTrace, publicKey, toyLadder, hopMultiply, x25519 } from "./ladder";
import { fAdd, fAddSteps, fOnCurve } from "./curve-field";
import { onCurve } from "./curve-real";
import { CHORD, DRIVER_PRIVATE, FIELD, FIELD_ADD, G, fieldAddWorking, pairsFor, pairwise, GROUP_ORDER, REAL, TANGENT, attackCost, chordSum, crew, curveSearch, doubling, hkdfTrace, hops, rungU, toyCurveExchange, toyRungs } from "./curve-demo";
import { architectPublic, insiderPublic, messageKey, sharedSecret } from "./exhibit7";
import { firstContact } from "./key-exchange-demo";

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

describe("the curve over the reals", () => {
    test("chord and tangent land back on y² = x³ + 2x + 2", () => {
        const s = chordSum();
        expect(s.kind).toBe("chord");
        if (s.kind !== "chord") return;
        expect(onCurve(REAL, CHORD.P)).toBe(true);
        expect(onCurve(REAL, s.third)).toBe(true);
        expect(onCurve(REAL, s.result)).toBe(true);
        // −R lies on the line through P and Q
        expect(s.third.y - CHORD.P.y).toBeCloseTo(s.lambda * (s.third.x - CHORD.P.x), 9);
        // The figure's points stay inside its plot (x ∈ [−1.5, 3], |y| ≤ 5)
        const d0 = doubling();
        for (const q of [CHORD.P, CHORD.Q, s.third, s.result, TANGENT, d0.result]) {
            expect(q!.x).toBeGreaterThan(-1.5);
            expect(q!.x).toBeLessThan(3);
            expect(Math.abs(q!.y)).toBeLessThan(5);
        }
        const d = doubling();
        expect(d.kind).toBe("tangent");
        if (d.kind !== "tangent") return;
        expect(d.lambda).toBeCloseTo(5 / (2 * Math.sqrt(5)), 12);
        expect(onCurve(REAL, d.result)).toBe(true);
        expect(TANGENT.x).toBe(1);
    });
});

describe("the curve mod 17", () => {
    test("textbook values: 19 elements, G = (5, 1), 2G = (6, 3), 19G = O", () => {
        expect(GROUP_ORDER).toBe(19);
        const h = hops();
        expect(h.length).toBe(18);
        expect(h[1]).toEqual({ k: 2, x: 6, y: 3 });
        expect(h[17]).toEqual({ k: 18, x: 5, y: 16 }); // 18G = −G
        expect(fAdd(FIELD, h[17], G)).toBeNull();
        h.forEach((q) => expect(fOnCurve(FIELD, q)).toBe(true));
        expect(new Set(h.map((q) => `${q.x},${q.y}`)).size).toBe(18);
        const t = fAddSteps(FIELD, G, G);
        expect(t.kind).toBe("tangent");
    });

    test("the toy exchange: 6G and 11G, both sides get 66G = 9G", () => {
        const x = toyCurveExchange();
        expect([x.a, x.b]).toEqual([6, 11]);
        expect(x.A).toEqual({ x: 16, y: 13 });
        expect(x.B).toEqual({ x: 13, y: 10 });
        expect(x.architect).toEqual(x.insider);
        expect([x.laps, x.k]).toEqual([3, 9]);
        expect(x.architect).toEqual({ x: 7, y: 6 });
        // chapter 06's b = 13 would have made B the mirror image of A
        const y = toyCurveExchange(6, 13);
        expect(y.B).toEqual({ x: y.A.x, y: 17 - y.A.y });
    });

    test("the ladder by hand: 11 = 1011 climbs (1, 2), (2, 3), (5, 6), (11, 12)", () => {
        expect(toyRungs().rungs.map((r) => [r.k0, r.k1])).toEqual([[1, 2], [2, 3], [5, 6], [11, 12]]);
        const l = toyRungs(13);
        expect(l.bits).toEqual([1, 1, 0, 1]);
        expect(l.rungs.map((r) => [r.k0, r.k1])).toEqual([[1, 2], [3, 4], [6, 7], [13, 14]]);
        l.rungs.forEach((r) => {
            expect(r.R0).toEqual(hopMultiply(FIELD, G, r.k0));
            expect(r.R1).toEqual(hopMultiply(FIELD, G, r.k1));
        });
        for (let k = 1; k < 40; k++) expect(toyLadder(FIELD, G, k).result).toEqual(hopMultiply(FIELD, G, k));
    });

    test("the first sum mod 17: 2G + 16G = 18G, slope 8 · 4⁻¹ ≡ 8 · 13 ≡ 2", () => {
        const w = fieldAddWorking(FIELD_ADD.P, FIELD_ADD.Q)!;
        expect([w.num, w.den, w.denInv, w.lambda]).toEqual([8, 4, 13, 2]);
        expect(w.result).toEqual({ x: 5, y: 16 });
        expect(w.third).toEqual(G);
        expect([w.xRaw, w.yRaw]).toEqual([-12, -1]);
        expect(hops()[1]).toMatchObject(FIELD_ADD.P);
        expect(hops()[15]).toMatchObject(FIELD_ADD.Q);
        const d = fieldAddWorking(G, G)!;
        expect(d.tangent).toBe(true);
        expect(d.result).toEqual({ x: 6, y: 3 });
        expect(fieldAddWorking(G, { x: 5, y: 16 })).toBeNull();
    });

    test("Varga's search finds a = 6 in six hops", () => {
        const x = toyCurveExchange();
        const s = curveSearch(x.A);
        expect(s.found).toBe(6);
        expect(s.tries.length).toBe(6);
        expect(curveSearch(x.B).found).toBe(11);
    });
});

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

    test("every rung holds (k·G, (k+1)·G) for the bits read so far (checked via Ed25519's birational map)", () => {
        const { rungs } = crew().architect.trace;
        expect(rungs.length).toBe(255);
        // u = (1 + y) / (1 − y) maps the Ed25519 base point to u = 9
        const uOf = (k: bigint) => {
            const { y } = ed25519.Point.BASE.multiply(k).toAffine();
            return fmod((BigInt(1) + y) * finv(fmod(BigInt(1) - y)));
        };
        expect(uOf(BigInt(1))).toBe(BASE_U);
        for (const i of [0, 1, 2, 3, 10, 100, 200]) {
            const r = rungs[i];
            const k = r.prefix % ORDER;
            expect(affine(r.r0)).toBe(uOf(k));
            expect(affine(r.r1)).toBe(uOf((r.prefix + BigInt(1)) % ORDER));
        }
        expect(rungs[0].prefix).toBe(BigInt(1));
        expect(rungU(rungs[254])).toEqual(crew().architect.public);
        const t0 = performance.now();
        rungs.forEach(rungU);
        expect(performance.now() - t0).toBeLessThan(500);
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
});

describe("the crew's exchange", () => {
    test("the two numbers Varga logged are the crew's X25519 public keys, computed by hand", () => {
        const c = crew();
        const log = firstContact();
        expect(hex(c.architect.public)).toBe(hex(architectPublic()));
        expect(hex(c.insider.public)).toBe(hex(insiderPublic()));
        expect(hex(log.architect)).toBe(hex(c.architect.public));
        expect(hex(log.insider)).toBe(hex(c.insider.public));
    });

    test("both sides get the same secret, and HKDF turns it into Exhibit 7's key", () => {
        const c = crew();
        expect(hex(c.shared.architect)).toBe(hex(c.shared.insider));
        expect(hex(c.shared.architect)).toBe(hex(sharedSecret()));
        const h = hkdfTrace(c.shared.architect);
        expect(hex(h.okm)).toBe(hex(h.check));
        expect(hex(h.okm)).toBe(hex(messageKey()));
        // A different label gives an unrelated key
        expect(hex(hkdfTrace(c.shared.architect, "lantern-job/reply").okm)).not.toBe(hex(h.okm));
    });

    test("three people, three pairwise keys, each pair agrees", () => {
        const p = pairwise();
        for (const [x, y] of [p.architectInsider, p.architectDriver, p.insiderDriver]) expect(hex(x)).toBe(hex(y));
        expect(hex(p.architectInsider[0])).toBe(hex(sharedSecret()));
        expect(new Set([p.architectInsider[0], p.architectDriver[0], p.insiderDriver[0]].map(hex)).size).toBe(3);
        expect(hex(p.pub.driver)).toBe(hex(nobleX25519.getPublicKey(DRIVER_PRIVATE)));
        expect([pairsFor(3), pairsFor(10)]).toEqual([3, 45]);
    });

    test("attack cost: about 2¹²⁶ steps for Pollard's rho, far beyond any lab", () => {
        const a = attackCost();
        expect(a.hopBits).toBe(252);
        expect(a.rhoRounded).toBe(126);
        expect(a.rhoBits).toBeGreaterThan(125.8);
        expect(a.rhoBits).toBeLessThan(125.9);
        expect(a.years).toBeGreaterThan(1e12);
        expect(a.universeAges).toBeGreaterThan(100);
    });
});
