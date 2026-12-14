// Chapter 06's paint-mixing analogy for Diffie–Hellman, as data.
//
// A mixture is a count of parts per pigment, so "the same paint" is exact: two mixtures are equal
// when their parts are. Its colour comes from a simple subtractive model: each pigment reflects some
// fraction of red, green and blue light, and a mixture reflects the parts-weighted geometric mean
// (Beer–Lambert: absorbances add). Crude next to real paint, but it makes blue and yellow green.

export type Pigment = { id: string; name: string; hex: string };

// Ochre is public. The two secrets are kept away from red, which belongs to Varga (DESIGN.md §2).
export const PIGMENTS = {
    ochre: { id: "ochre", name: "Yellow ochre", hex: "#e0ac3a" },
    prussian: { id: "prussian", name: "Prussian blue", hex: "#1d3f73" },
    umber: { id: "umber", name: "Burnt umber", hex: "#6e4a2c" },
} as const satisfies Record<string, Pigment>;

export type PigmentId = keyof typeof PIGMENTS;
export type Mixture = Partial<Record<PigmentId, number>>;

export const pot = (id: PigmentId, parts = 1): Mixture => ({ [id]: parts });

// Pour mixtures together: parts add up
export const combine = (...mixtures: Mixture[]): Mixture => {
    const out: Mixture = {};
    for (const m of mixtures) for (const [id, n] of Object.entries(m) as [PigmentId, number][]) out[id] = (out[id] ?? 0) + n;
    return out;
};

export const totalParts = (m: Mixture) => Object.values(m).reduce((s: number, n) => s + (n ?? 0), 0);

// Equal as paint: the same proportions of each pigment (2 + 2 parts is the same colour as 1 + 1)
export const samePaint = (x: Mixture, y: Mixture) => {
    const tx = totalParts(x), ty = totalParts(y);
    const ids = new Set([...Object.keys(x), ...Object.keys(y)] as PigmentId[]);
    return Array.from(ids).every((id) => Math.abs((x[id] ?? 0) / tx - (y[id] ?? 0) / ty) < 1e-12);
};

// sRGB ↔ linear light
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export const parseHex = (hex: string): [number, number, number] => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
};
const toHex = (rgb: number[]) => "#" + rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("");

// The colour of a mixture: per channel, the parts-weighted geometric mean of the pigments' reflectance
export const colourOf = (m: Mixture) => {
    const total = totalParts(m);
    if (total === 0) return "#ffffff";
    const logs = [0, 0, 0];
    for (const [id, n] of Object.entries(m) as [PigmentId, number][]) {
        const rgb = parseHex(PIGMENTS[id].hex);
        rgb.forEach((c, i) => { logs[i] += (n / total) * Math.log(Math.max(toLinear(c / 255), 1e-4)); });
    }
    return toHex(logs.map((l) => toSrgb(Math.exp(l)) * 255));
};

// Distance between two colours in sRGB units (0 … 441), to show Varga's paint is visibly off
export const colourDistance = (x: string, y: string) => {
    const a = parseHex(x), b = parseHex(y);
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};

// The whole exchange. Public: the base and both mixes. Secret: each side's own pot.
export const paintExchange = () => {
    const base = pot("ochre");
    const architectSecret = pot("prussian");
    const insiderSecret = pot("umber");
    const architectMix = combine(base, architectSecret);
    const insiderMix = combine(base, insiderSecret);
    // Each adds their own secret to the mix that came across
    const architectFinal = combine(insiderMix, architectSecret);
    const insiderFinal = combine(architectMix, insiderSecret);
    // All Varga can do is pour together what she heard: one part of ochre too many
    const varga = combine(architectMix, insiderMix);
    return { base, architectSecret, insiderSecret, architectMix, insiderMix, architectFinal, insiderFinal, varga };
};
