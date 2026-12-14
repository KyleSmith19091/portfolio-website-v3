// Chapter 04's data: the plan line's first block going through AES-256 with the crew's key, the
// one-bit twin for the avalanche, the floor plan encrypted in ECB and CTR, and the Driver's line
// that chapter 05 tampers with. Everything here uses the hand-written AES in aes.ts.
import { avalanche, ctrEncrypt, ctrKeystream, ecbEncrypt, expandKey, traceBlock } from "./aes";
import { Bitmap, floorPlan } from "./blueprint";
import { ctrStart } from "./gcm";
import { flipBit } from "./otp";
import { LINE_KEY, LINE_NONCE, PLAN_LINE, derive, encode } from "./plan-line";

export const KEY = LINE_KEY;
export const ROUND_KEYS = expandKey(KEY);

// "VAULT OPENS 02:1": AES only ever sees 16 bytes at a time
export const PLAN_BLOCK = encode(PLAN_LINE).slice(0, 16);
export const planTrace = () => traceBlock(KEY, PLAN_BLOCK, ROUND_KEYS);

// The avalanche: flip the last bit of V and it becomes W
export const TWIN_BLOCK = flipBit(PLAN_BLOCK, 0, 7);
export const twinTrace = () => traceBlock(KEY, TWIN_BLOCK, ROUND_KEYS);
export const planAvalanche = () => avalanche(KEY, PLAN_BLOCK, TWIN_BLOCK);

// The cipher box in chapter 02 was AES-256-CTR all along
export const planLineCtr = () => ctrEncrypt(KEY, LINE_NONCE, encode(PLAN_LINE));

// ---- The floor plan as an ordinary image: four bytes (red, green, blue, alpha) per pixel ----

export const PAPER = 0xff;
export const INK = 0x17;

export const toPixels = (bm: Bitmap) => {
    const out = new Uint8Array(bm.bits.length * 4);
    bm.bits.forEach((on, i) => {
        const v = on ? INK : PAPER;
        out.set([v, v, v, 0xff], i * 4);
    });
    return out;
};

export const FLOOR_NONCE = derive("chapter-04/floor-plan-nonce", 16);

export const floorPlanImage = () => {
    const bm = floorPlan();
    const pixels = toPixels(bm);
    return {
        width: bm.width,
        height: bm.height,
        pixels,
        blocks: pixels.length / 16,
        ecb: ecbEncrypt(KEY, pixels),
        keystream: ctrKeystream(KEY, FLOOR_NONCE, pixels.length),
        ctr: ctrEncrypt(KEY, FLOOR_NONCE, pixels),
    };
};

// How many distinct 16-byte blocks a byte string has (ECB leaks exactly this pattern)
export const distinctBlocks = (data: Uint8Array) => {
    const seen = new Set<string>();
    for (let i = 0; i < data.length; i += 16) seen.add(Array.from(data.subarray(i, i + 16)).join(","));
    return seen.size;
};

// Varga's trick on an ECB image: find the most common ciphertext block (the white paper), paint it
// white and every other block ink. She never decrypts anything; she only compares blocks.
export const blockMask = (data: Uint8Array, width: number, height: number): Bitmap => {
    const key = (i: number) => Array.from(data.subarray(16 * i, 16 * i + 16)).join(",");
    const counts = new Map<string, number>();
    for (let i = 0; i < data.length / 16; i++) counts.set(key(i), (counts.get(key(i)) ?? 0) + 1);
    const commonest = Array.from(counts).sort((a, b) => b[1] - a[1])[0][0];
    const bits = new Uint8Array(width * height);
    for (let p = 0; p < bits.length; p++) bits[p] = key(Math.floor((p * 4) / 16)) === commonest ? 0 : 1;
    return { width, height, bits };
};

// ---- Hand-off to chapter 05: the Driver's line, sealed with CTR ----

// The Driver's line really goes out in AES-GCM (chapter 05), whose message stream is plain CTR starting
// at the counter block nonce ‖ 00000002. So this CTR ciphertext is byte for byte what GCM sends.
export const DRIVER_LINE = "EXIT NORTH";
export const DRIVER_IV = derive("chapter-05/driver-iv", 12);
export const DRIVER_NONCE = ctrStart(DRIVER_IV);
export const driverKeystream = () => ctrKeystream(KEY, DRIVER_NONCE, DRIVER_LINE.length);
export const driverCipher = () => ctrEncrypt(KEY, DRIVER_NONCE, encode(DRIVER_LINE));
