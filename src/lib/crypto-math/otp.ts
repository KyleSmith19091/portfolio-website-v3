// a ⊕ b, byte by byte. Both must be the same length: a pad page covers the message exactly.
export const xor = (a: ArrayLike<number>, b: ArrayLike<number>) => {
    if (a.length !== b.length) throw new Error(`xor: lengths differ (${a.length} vs ${b.length})`);
    const out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i];
    return out;
};
