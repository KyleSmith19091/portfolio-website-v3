// Chapter 06: signatures with Ed25519, written out by hand (RFC 8032) so the chapter can show every value:
// the one-time number r, R = r·G, the hash h, S = r + h·s, and both sides of the check S·G = R + h·P.
// Curve arithmetic comes from @noble/curves; the tests check sign/verify byte for byte against it.
import { ed25519 } from "@noble/curves/ed25519.js";
import { sha512 } from "@noble/hashes/sha2.js";
import { crew } from "./curve-demo";
import { derive, encode } from "./plan-line";

const Point = ed25519.Point;
export const ORDER = Point.Fn.ORDER;

const le = (b: Uint8Array) => b.reduceRight((n, x) => (n << BigInt(8)) | BigInt(x), BigInt(0));
const toLE32 = (n: bigint) => Uint8Array.from({ length: 32 }, (_, i) => Number((n >> BigInt(8 * i)) & BigInt(255)));
const modL = (n: bigint) => ((n % ORDER) + ORDER) % ORDER;
const concat = (...parts: Uint8Array[]) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
};

// The Architect's long-term signing key, and Varga's (she can sign too, just not as the Architect)
export const ARCHITECT_SIGNING = derive("chapter-06/architect-signing", 32);
export const VARGA_SIGNING = derive("chapter-06/varga-signing", 32);

export const keyOf = (secret: Uint8Array) => {
    const e = ed25519.utils.getExtendedPublicKey(secret);
    return { s: e.scalar, prefix: e.prefix, P: e.point, PBytes: e.pointBytes };
};

// h = SHA-512(R ‖ P ‖ message), read as a number and wrapped at the group size
export const challenge = (RBytes: Uint8Array, PBytes: Uint8Array, message: Uint8Array) => modL(le(sha512(concat(RBytes, PBytes, message))));

// Signing, step by step
export const signTrace = (secret: Uint8Array, message: Uint8Array) => {
    const { s, prefix, PBytes } = keyOf(secret);
    // r comes from hashing part of the secret with the message: fresh for every message, never random
    const r = modL(le(sha512(concat(prefix, message))));
    const R = Point.BASE.multiply(r);
    const RBytes = R.toBytes();
    const h = challenge(RBytes, PBytes, message);
    const S = modL(r + h * s);
    return { s, r, RBytes, h, S, PBytes, signature: concat(RBytes, toLE32(S)) };
};

// Checking: S·G against R + h·P, with both sides exposed
export const verifyTrace = (PBytes: Uint8Array, message: Uint8Array, signature: Uint8Array) => {
    const RBytes = signature.slice(0, 32);
    const S = le(signature.slice(32));
    const h = challenge(RBytes, PBytes, message);
    const left = S === BigInt(0) ? Point.ZERO : Point.BASE.multiply(S);
    const right = Point.fromBytes(RBytes).add(Point.fromBytes(PBytes).multiply(h === BigInt(0) ? BigInt(1) : h));
    const lhs = left.toBytes();
    const rhs = right.toBytes();
    return { h, lhs, rhs, valid: S < ORDER && left.equals(right) };
};

// The story: the Architect signs their X25519 public number A before sending it
export const signedExchange = () => {
    const A = crew().architect.public;
    const sig = signTrace(ARCHITECT_SIGNING, A);
    return { A, ...sig, check: verifyTrace(sig.PBytes, A, sig.signature) };
};

// Varga swaps in her own public number and signs it with her own key; the Insider checks against the
// Architect's public key and it fails
export const vargaSwap = () => {
    const fake = derive("chapter-06/varga-x25519-public", 32);
    const sig = signTrace(VARGA_SIGNING, fake);
    return { fake, signature: sig.signature, check: verifyTrace(keyOf(ARCHITECT_SIGNING).PBytes, fake, sig.signature) };
};

// One letter changed: two unrelated hashes
export const HASH_A = "VAULT OPENS 02:10";
export const HASH_B = "VAULT OPENS 02:11";
export const hashPair = () => ({ a: sha512(encode(HASH_A)), b: sha512(encode(HASH_B)) });
export const bitsDiffer = (x: Uint8Array, y: Uint8Array) => x.reduce((n, b, i) => {
    let v = b ^ y[i];
    let c = 0;
    for (; v; v &= v - 1) c++;
    return n + c;
}, 0);

// The fingerprint printed in the auction catalogue: the first bytes of the hash of the public key
export const catalogueFingerprint = () => sha512(keyOf(ARCHITECT_SIGNING).PBytes).slice(0, 8);

export const MESSAGE = "VAULT OPENS 02:10";
