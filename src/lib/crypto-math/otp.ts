// Chapter 03: the one-time pad.
//
// The plan line XORed with page 1 of the notebook (padPage from plan-line.ts), the decoy page that
// "decrypts" the same ciphertext to a different line, and the notebook running out.
import { PLAN_LINE, encode, padPage } from "./plan-line";

// a ⊕ b, byte by byte. Both must be the same length: a pad page covers the message exactly.
export const xor = (a: ArrayLike<number>, b: ArrayLike<number>) => {
    if (a.length !== b.length) throw new Error(`xor: lengths differ (${a.length} vs ${b.length})`);
    const out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i];
    return out;
};

// Bit k of a byte, k = 0 is the leftmost (most significant) bit, as it's written
export const bitAt = (b: number, k: number) => (b >> (7 - k)) & 1;

// A copy of bytes with one bit flipped
export const flipBit = (bytes: Uint8Array, index: number, k: number) => {
    const out = bytes.slice();
    out[index] ^= 1 << (7 - k);
    return out;
};

// The line, page 1 under it, and the ciphertext Varga intercepts
export const PLAN_BYTES = encode(PLAN_LINE);
export const PAGE_1 = padPage(PLAN_BYTES.length);
export const otpCipher = (message = PLAN_BYTES, page = PAGE_1) => xor(message, page);

// Perfect secrecy, made concrete: for any guess of the same length there's exactly one page k = m ⊕ c
// that turns Varga's ciphertext into that guess
export const DECOY_LINE = "VAULT OPENS 04:45";
export const pageFor = (guess: string, c: Uint8Array) => xor(encode(guess), c);

// Every page is one of 2^bits equally likely pages
export const pageBits = (length: number) => length * 8;

// The notebook: a fixed supply of random bytes, in 1 KB pages. Each message burns the pages it touches.
export const PAGE_BYTES = 1024;
export const BOOK_PAGES = 64;

export type BookMessage = { label: string; bytes: number };
export type BookEntry = BookMessage & {
    // Pages this message needs, and the first page it uses
    pages: number;
    first: number;
    // Pages it actually got (fewer once the book runs out) and how many it's short
    got: number;
    short: number;
};

export const bookUsage = (messages: BookMessage[], pages = BOOK_PAGES, pageBytes = PAGE_BYTES): BookEntry[] => {
    let next = 0;
    return messages.map((m) => {
        const need = Math.ceil(m.bytes / pageBytes);
        const got = Math.max(0, Math.min(need, pages - next));
        const entry = { ...m, pages: need, first: next, got, short: need - got };
        next += got;
        return entry;
    });
};
