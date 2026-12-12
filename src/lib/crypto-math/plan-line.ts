// Chapter 02: one line of the plan, taken apart into numbers.
//
// Every representation the chapter shows (code points, hex, bits, the line as one big
// integer, its ciphertext) is computed here so the figure can't drift from the maths.
import { ctr } from "@noble/ciphers/aes.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/ciphers/utils.js";

export const PLAN_LINE = "VAULT OPENS 02:10";

export const encode = (text: string) => new TextEncoder().encode(text);
export const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

export const hex = (b: number) => b.toString(16).padStart(2, "0");
export const bin = (b: number) => b.toString(2).padStart(8, "0");

// b = hi·16 + lo: the two hex digits of a byte, and the four bits each one stands for
export const nibbles = (b: number) => ({ hi: b >> 4, lo: b & 0x0f, hiBits: (b >> 4).toString(2).padStart(4, "0"), loBits: (b & 0x0f).toString(2).padStart(4, "0") });

// The whole byte string read as one big-endian integer
export const toBigInt = (bytes: ArrayLike<number>) => Array.from(bytes).reduce((n, b) => (n << BigInt(8)) | BigInt(b), BigInt(0));
export const fromBigInt = (n: bigint, length: number) => {
    const out = new Uint8Array(length);
    for (let i = length - 1; i >= 0; i--) {
        out[i] = Number(n & BigInt(0xff));
        n >>= BigInt(8);
    }
    return out;
};

// One column per character: the character, its UTF-8 bytes and their readings
export type Glyph = { char: string; bytes: number[] };
export const glyphs = (text: string): Glyph[] => Array.from(text, (char) => ({ char, bytes: Array.from(encode(char)) }));

// Fixed demo keys, derived from labels so every reader sees the same bytes. (Never do this with real keys.)
export const derive = (label: string, length: number) => sha256(utf8ToBytes(`lantern-job/${label}`)).slice(0, length);
export const LINE_KEY = derive("chapter-02/key", 32);
export const VARGA_GUESS = derive("chapter-02/varga-guess", 32);
export const LINE_NONCE = derive("chapter-02/nonce", 16);

// AES-256-CTR keeps the length: 17 bytes in, 17 bytes out, so each cell of the figure maps to one byte
export const encryptLine = (key = LINE_KEY, text = PLAN_LINE) => ctr(key, LINE_NONCE).encrypt(encode(text));
export const decryptLine = (ciphertext: Uint8Array, key: Uint8Array) => ctr(key, LINE_NONCE).decrypt(ciphertext);

// Chapter 03's "book of random pages": the first page, as many bytes as needed
export const padPage = (length: number) => {
    const out = new Uint8Array(length);
    for (let i = 0; i * 32 < length; i++) out.set(derive(`pad/page-1/${i}`, 32).slice(0, length - i * 32), i * 32);
    return out;
};
