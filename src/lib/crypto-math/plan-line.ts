// Chapter 02: one line of the plan, taken apart into numbers.
//
// Every representation the chapter shows (code points, hex, bits, the line as one big
// integer, its ciphertext) is computed here so the figure can't drift from the maths.
import { sha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/ciphers/utils.js";

export const PLAN_LINE = "VAULT OPENS 02:10";

export const encode = (text: string) => new TextEncoder().encode(text);
export const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

export const hex = (b: number) => b.toString(16).padStart(2, "0");
export const bin = (b: number) => b.toString(2).padStart(8, "0");

// One column per character: the character, its UTF-8 bytes and their readings
export type Glyph = { char: string; bytes: number[] };
export const glyphs = (text: string): Glyph[] => Array.from(text, (char) => ({ char, bytes: Array.from(encode(char)) }));

// Fixed demo keys, derived from labels so every reader sees the same bytes. (Never do this with real keys.)
export const derive = (label: string, length: number) => sha256(utf8ToBytes(`lantern-job/${label}`)).slice(0, length);
export const LINE_KEY = derive("chapter-02/key", 32);
// Chapter 03's "book of random pages": the first page, as many bytes as needed
export const padPage = (length: number) => {
    const out = new Uint8Array(length);
    for (let i = 0; i * 32 < length; i++) out.set(derive(`pad/page-1/${i}`, 32).slice(0, length - i * 32), i * 32);
    return out;
};
