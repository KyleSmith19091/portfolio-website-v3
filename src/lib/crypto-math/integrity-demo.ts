// Chapter 05's data: the Driver's line sealed in AES-256-GCM with the crew's key, Varga's bit flips,
// and why the tag gives her away. Everything uses the hand-written GCM in gcm.ts.
import { DRIVER_IV, DRIVER_LINE, KEY } from "./aes-demo";
import { gcmOpen, gcmSeal, hPower, tagShift, xor16 } from "./gcm";
import { flipBit, xor } from "./otp";
import { encode } from "./plan-line";

export { DRIVER_IV, DRIVER_LINE };
export const REROUTE_LINE = "EXIT SOUTH";

export const driverBytes = () => encode(DRIVER_LINE);
export const sealDriver = () => gcmSeal(KEY, DRIVER_IV, driverBytes());
export const openDriver = (ciphertext: Uint8Array, tag: Uint8Array) => gcmOpen(KEY, DRIVER_IV, ciphertext, tag);

// One flipped bit: the last bit of the N in NORTH. In CTR the same bit of the plaintext flips: N → O.
export const ONE_BIT = { index: 5, bit: 7 } as const;
export const oneBitFlip = (c: Uint8Array) => flipBit(c, ONE_BIT.index, ONE_BIT.bit);

// Varga's edit: Δ = what it says ⊕ what she wants it to say. She needs a guess, never the key.
export const delta = (from = DRIVER_LINE, to = REROUTE_LINE) => xor(encode(from), encode(to));
export const reroute = (c: Uint8Array, from = DRIVER_LINE, to = REROUTE_LINE) => xor(c, delta(from, to));

// What she would have to add to the tag to get away with it: Δ·H². Only the key holders can compute it.
export const forgery = () => {
    const s = sealDriver();
    const shift = tagShift(s.h, delta());
    return { ...s, h2: hPower(s.h, 2), shift, forgedTag: xor16(s.tag, shift) };
};

// Lines of the same length that the playground offers as targets
export const TARGETS = [REROUTE_LINE, "ABORT. RUN", DRIVER_LINE];
