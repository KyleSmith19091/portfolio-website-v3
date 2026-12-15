import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import TeX from "../../math";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { SBOX, gfInverse, mulTrace, popcount } from "@/lib/crypto-math/aes";
import { blueprintPage } from "@/lib/crypto-math/blueprint";
import { hex } from "@/lib/crypto-math/plan-line";
import { SHUFFLED, V, mixCopies, recipe, sources, substituted, survivors, timesThree, withoutConstant } from "@/lib/crypto-math/sbox-demo";
import { Chip, Op, Pic, Row, Step, enter, x } from "./03-visual";

// Step indices of chapter 04's stage (kept in one place so text and visual stay in sync)
export const STEP = {
    rules: 0,
    shuffle: 1,
    formula: 2,
    curve: 3,
    recipe: 4,
    bytes: 5,
    apply: 6,
    tells: 7,
    rotate: 8,
    odd: 9,
    constant: 10,
    silhouette: 11,
    // Drawn by NonceIdea (04-nonce-visual.tsx), not SboxVisual
    nonce: 12,
    sharing: 13,
} as const;

// Steps without their own figure (figure: false in the chapter) share the next step's scene
const sceneFor = (step: number) => (step === STEP.tells ? STEP.rotate : step);

const titles: Record<number, string> = {
    [STEP.rules]: "Rule 2 · small change in, big change out",
    [STEP.shuffle]: "Option one · shuffle by hand",
    [STEP.formula]: "Option two · a formula · times 3",
    [STEP.curve]: "Option three · invert · why 1/x",
    [STEP.recipe]: "The recipe · invert, mix, add 63",
    [STEP.bytes]: "Step one · multiplying bytes",
    [STEP.apply]: "Step one · every byte → its inverse",
    [STEP.rotate]: "Step two · mix the bits",
    [STEP.odd]: "Step two · why five bits",
    [STEP.constant]: "Step three · the constant 63",
    [STEP.silhouette]: "c₁ ⊕ c₂ · through the S-box",
};

// The visual for chapter 04: the rules, three ways to fill the table, AES's recipe for one byte,
// then each piece of the recipe, then the blueprints again.
export const SboxVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => substituted(), []);
    const scene = sceneFor(step);

    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={scene} className="inline-block" {...enter}>{titles[scene]}</motion.span>
                </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
                <motion.div key={scene} className="w-full flex flex-col items-center" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                    {scene === STEP.rules && <BitFlip />}
                    {scene === STEP.shuffle && <Candidate f={(b) => SHUFFLED[b]} checks={[true, true, false]} />}
                    {scene === STEP.formula && <Candidate f={timesThree} checks={[true, false, true]} />}
                    {scene === STEP.curve && <InverseCurve />}
                    {scene === STEP.recipe && <Recipe />}
                    {scene === STEP.bytes && <ByteMultiply />}
                    {scene === STEP.apply && <Invert />}
                    {scene === STEP.rotate && <Rotate />}
                    {scene === STEP.odd && <OddCopies />}
                    {scene === STEP.constant && <Constant />}
                    {scene === STEP.silhouette && <Silhouette data={data} />}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

// ---- Ways to fill the table ----

// All 256 bytes plotted against their replacement, with V and its two neighbours ringed
const MapPlot = ({ f, label }: { f: (b: number) => number; label: string }) => {
    const size = 256;
    const marks = [V, V + 1, V + 2];
    return (
        <svg viewBox={`-14 -6 ${size + 20} ${size + 20}`} className="w-44 sm:w-56 lg:w-80" role="img" aria-label={label}>
            <rect x={0} y={0} width={size} height={size} fill="none" stroke={color.faint} />
            {Array.from({ length: 256 }, (_, b) => (
                <motion.circle key={b} cx={b + 0.5} cy={size - f(b) - 0.5} r={1.6} fill={color.ink} initial={false} animate={{ opacity: 1 }} transition={{ delay: 0.2 + b * 0.004, duration: duration.fast }} />
            ))}
            {marks.map((b, i) => (
                <motion.g key={b} initial={false} animate={{ opacity: 1 }} transition={{ delay: 1.4 + i * 0.25, duration: duration.fast }}>
                    <circle cx={b + 0.5} cy={size - f(b) - 0.5} r={5} fill="none" stroke={color.red} strokeWidth={1.5} />
                    <text x={b + 9} y={size - f(b) + 3} fontSize={10} fill={color.red} fontFamily="monospace">{hex(b)}→{hex(f(b))}</text>
                </motion.g>
            ))}
            <text x={size / 2} y={size + 12} fontSize={9} fill={color.muted} textAnchor="middle">byte</text>
            <text x={-6} y={size / 2} fontSize={9} fill={color.muted} textAnchor="middle" transform={`rotate(-90 -6 ${size / 2})`}>replacement</text>
        </svg>
    );
};

const RULES = ["Undo-able", "Small change in, big change out", "Anyone can check it"];

// The three rules, each passed or failed
const RuleChecks = ({ checks }: { checks: boolean[] }) => (
    <ul className="flex flex-col gap-1.5 lg:gap-2 text-xs lg:text-sm">
        {RULES.map((r, i) => (
            <motion.li key={r} className="flex items-center gap-2" initial={false} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.2, duration: duration.fast }}>
                <span className="w-4 text-center font-medium" style={{ color: checks[i] ? color.ink : color.red }}>{checks[i] ? "✓" : "✗"}</span>
                <span style={{ color: checks[i] ? color.ink : color.red }}>{r}</span>
            </motion.li>
        ))}
    </ul>
);

const Candidate = ({ f, checks }: { f: (b: number) => number; checks: boolean[] }) => (
    <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-12">
        <MapPlot f={f} label="Every byte plotted against its replacement in this table" />
        <RuleChecks checks={checks} />
    </div>
);

// AES's recipe, run on V: invert, mix, add 63. The result is the table's entry at row 5, column 6.
const Recipe = () => {
    const inv = gfInverse(V);
    const mixed = withoutConstant(V);
    const at = (i: number) => ({ initial: false, animate: { opacity: 1 }, transition: { delay: 0.2 + i * 0.35, duration: duration.fast } });
    return (
        <div className="flex flex-col items-center gap-5 lg:gap-8">
            <div className="flex items-center gap-1 lg:gap-2">
                <motion.span {...at(0)}><Chip b={V} /></motion.span>
                <motion.span {...at(1)} className="flex items-center gap-1 lg:gap-2"><Step label="invert" /><Chip b={inv} /></motion.span>
                <motion.span {...at(2)} className="flex items-center gap-1 lg:gap-2"><Step label="mix" /><Chip b={mixed} /></motion.span>
                <motion.span {...at(3)} className="flex items-center gap-1 lg:gap-2"><Step label="⊕ 63" /><Chip b={SBOX[V]} tone="cipher" /></motion.span>
            </div>
            <motion.div {...at(4)} className="text-sm lg:text-xl"><TeX>{String.raw`S(${x(V)}) = ${x(SBOX[V])} \quad \text{row 5, column 6}`}</TeX></motion.div>
            <motion.div {...at(5)} className="text-xs lg:text-sm text-[#70747d] text-center">All 256 entries are built the same way</motion.div>
        </div>
    );
};

// ---- The blueprints, through the S-box ----

export const Silhouette = ({ data }: { data: ReturnType<typeof substituted> }) => (
    <div className="flex flex-col items-center gap-4 lg:gap-8">
        <Row>
            <Pic bitmap={data.c1} label="S(m₁ ⊕ k)" tone="cipher" /><Op>⊕</Op><Pic bitmap={data.c2} label="S(m₂ ⊕ k)" tone="cipher" /><Op>=</Op>
            <Pic bitmap={data.overlay} label="A silhouette" tone="red" />
        </Row>
        <motion.div {...enter} transition={{ ...enter.transition, delay: duration.base }} className="text-xs lg:text-sm text-[#70747d] text-center">
            {data.equalBytes.toLocaleString()} of {data.totalBytes.toLocaleString()} bytes are the same in both drawings, so they still cancel
        </motion.div>
    </div>
);

// ---- Rule 2: one flipped bit ----

// Click a bit of the input to flip it. XOR alone flips exactly that bit of the output; the S-box flips
// about half of them, with no pattern to which. Starts on bit 0, the 56 → 57 example.
const BitFlip = () => {
    const [bit, setBit] = useState(0);
    const k = useMemo(() => blueprintPage()[0], []);
    const b = V;
    const b2 = V ^ (1 << bit);
    const panel = (name: string, out: number, out2: number) => {
        const flips = popcount(out ^ out2);
        return (
            <div className="flex flex-col items-center gap-2 lg:gap-3">
                <span className={labelClass}>{name}</span>
                <div className="flex flex-col items-center gap-1.5 lg:gap-2">
                    <Bits value={out} tone="cipher" />
                    <Bits value={out2} against={out} tone="cipher" />
                </div>
                <span className="text-xs lg:text-sm" style={{ color: flips > 1 ? color.ink : color.red }}>{flips} of 8 output bits flip</span>
            </div>
        );
    };
    return (
        <div className="flex flex-col items-center gap-6 lg:gap-10">
            <div className="flex flex-col items-center gap-2 lg:gap-3">
                <span className={labelClass}>Input · click a bit to flip it</span>
                <div className="flex gap-1 font-mono tabular-nums text-sm lg:text-lg" role="group" aria-label={`Input byte ${hex(b2)}`}>
                    {Array.from({ length: 8 }, (_, i) => {
                        const pos = 7 - i;
                        const flipped = pos === bit;
                        return (
                            <button
                                key={pos}
                                type="button"
                                onClick={() => setBit(pos)}
                                aria-pressed={flipped}
                                aria-label={`Flip bit ${pos}`}
                                className={`w-7 h-9 lg:w-9 lg:h-11 flex items-center justify-center cursor-none ${i === 4 ? "ml-1" : ""}`}
                                style={{
                                    outline: `1.5px solid ${flipped ? color.red : color.faint}`,
                                    outlineOffset: -1,
                                    color: flipped ? color.red : color.ink,
                                    background: flipped ? color.redWash : color.paper,
                                }}
                            >
                                {(b2 >> pos) & 1}
                            </button>
                        );
                    })}
                </div>
                <span className="text-[10px] lg:text-xs text-[#70747d] font-mono">{hex(b)} → {hex(b2)}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-8 lg:gap-16">
                {panel("XOR with the key", b ^ k, b2 ^ k)}
                {panel("S-box", SBOX[b], SBOX[b2])}
            </div>
        </div>
    );
};

const Bits = ({ value, against, tone = "plain" }: { value: number; against?: number; tone?: "plain" | "cipher" }) => (
    <span className="flex gap-px lg:gap-0.5 font-mono tabular-nums text-[11px] lg:text-base">
        {Array.from({ length: 8 }, (_, k) => {
            const bit = (value >> (7 - k)) & 1;
            const changed = against !== undefined && bit !== ((against >> (7 - k)) & 1);
            return (
                <span
                    key={k}
                    className={`w-4 h-5 lg:w-6 lg:h-7 flex items-center justify-center ${k === 4 ? "ml-0.5 lg:ml-1" : ""}`}
                    style={{
                        backgroundImage: tone === "cipher" ? hatchLight : undefined,
                        outline: `1px solid ${changed ? color.red : color.faint}`,
                        outlineOffset: -1,
                        color: changed ? color.red : color.ink,
                        background: changed ? color.redWash : undefined,
                    }}
                >
                    {bit}
                </span>
            );
        })}
    </span>
);

// ---- Invert, then mix ----

const Invert = () => (
    <div className="flex flex-col items-center gap-3 lg:gap-6 w-full">
        <div className="text-sm lg:text-2xl"><TeX>{String.raw`${x(V)} \;\rightarrow\; ${x(gfInverse(V))}`}</TeX></div>
        <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-12">
            <MapPlot f={gfInverse} label="Every byte plotted against its inverse: the points scatter with no visible pattern" />
            <RuleChecks checks={[true, true, true]} />
        </div>
        <div className="text-xs lg:text-sm text-[#70747d] text-center">Neighbours land far apart</div>
    </div>
);

// Ordinary 1/x: big numbers crowd together, small ones fly apart
const InverseCurve = () => {
    const w = 260;
    const h = 200;
    const max = 5;
    const sx = (v: number) => 20 + (v / max) * (w - 30);
    const sy = (v: number) => h - 20 - (v / max) * (h - 30);
    const curve = Array.from({ length: 120 }, (_, i) => 0.2 + (i / 119) * (max - 0.2)).map((v) => `${sx(v)},${sy(1 / v)}`).join(" ");
    const marks = [
        { v: 0.25, label: "¼ → 4" },
        { v: 0.5, label: "½ → 2" },
        { v: 4, label: "4 → 0.25" },
        { v: 5, label: "5 → 0.2" },
    ];
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6">
            <div className="text-sm lg:text-2xl"><TeX>{String.raw`x \cdot x^{-1} = 1 \qquad 5 \cdot \tfrac{1}{5} = 1`}</TeX></div>
            <svg viewBox={`0 0 ${w} ${h}`} className="w-60 lg:w-96" role="img" aria-label="The curve y = 1/x: small x values map far apart, large x values crowd together near zero">
                <line x1={sx(0)} y1={sy(0)} x2={sx(max)} y2={sy(0)} stroke={color.faint} />
                <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(max)} stroke={color.faint} />
                <motion.polyline points={curve} fill="none" stroke={color.ink} strokeWidth={1.5} initial={false} animate={{ pathLength: 1 }} transition={{ duration: duration.slow, ease }} />
                {marks.map((m, i) => (
                    <motion.g key={m.v} initial={false} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.3, duration: duration.fast }}>
                        <line x1={sx(m.v)} y1={sy(0)} x2={sx(m.v)} y2={sy(1 / m.v)} stroke={color.red} strokeDasharray="2 2" />
                        <line x1={sx(0)} y1={sy(1 / m.v)} x2={sx(m.v)} y2={sy(1 / m.v)} stroke={color.red} strokeDasharray="2 2" />
                        <circle cx={sx(m.v)} cy={sy(1 / m.v)} r={3} fill={color.red} />
                        <text x={sx(m.v) + 6} y={sy(1 / m.v) - 6} fontSize={9} fill={color.red} fontFamily="monospace">{m.label}</text>
                    </motion.g>
                ))}
                <text x={sx(max)} y={h - 4} fontSize={9} fill={color.muted} textAnchor="end">x</text>
                <text x={4} y={sy(max) + 4} fontSize={9} fill={color.muted}>1/x</text>
            </svg>
            <div className="text-xs lg:text-sm text-[#70747d] text-center">Small numbers fly apart · big numbers crowd together</div>
        </div>
    );
};

// 56 × 87 the AES way: shifted copies XORed together (no carries), then the overflow folded away
// with 1 0001 1011, lined up under the leftmost stray bit. Every row comes from mulTrace.
const WIDTH = 15;

const BitLine = ({ value, op, label, shift = 0, len, tone = "plain", delay }: {
    value: number; op: string; label: string; shift?: number; len: number; tone?: "plain" | "fold" | "result"; delay: number;
}) => (
    <motion.div className="flex items-center gap-2 lg:gap-3" initial={false} animate={{ opacity: 1, x: 0 }} transition={{ delay, duration: duration.fast, ease }}>
        <span className="w-3 text-right text-[#70747d] text-xs lg:text-base">{op}</span>
        <span className="flex font-mono tabular-nums text-[10px] lg:text-sm">
            {Array.from({ length: WIDTH }, (_, k) => {
                const pos = WIDTH - 1 - k;
                const inside = pos >= shift && pos < shift + len;
                const bit = (value >> pos) & 1;
                const spill = pos >= 8;
                return (
                    <span
                        key={k}
                        className="w-[11px] lg:w-[17px] text-center"
                        style={{
                            background: spill ? color.wash : undefined,
                            color: !inside ? "transparent" : tone === "fold" ? color.muted : spill && bit && tone === "result" ? color.red : color.ink,
                            fontWeight: tone === "result" ? 600 : 400,
                        }}
                    >
                        {inside ? bit : "·"}
                    </span>
                );
            })}
        </span>
        <span className={`${labelClass} !text-[9px] lg:!text-[11px] !tracking-[0.08em] w-24 lg:w-36`}>{label}</span>
    </motion.div>
);

const ByteMultiply = () => {
    const t = mulTrace(V, gfInverse(V));
    let running = t.product;
    const folds = t.reductions.map((r) => {
        running ^= 0x11b << r;
        return { r, after: running };
    });
    let d = 0.2;
    const next = () => (d += 0.22);
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-5">
            <div className="text-sm lg:text-xl"><TeX>{String.raw`\tfrac{1}{86} = \textcolor{${color.red}}{0.0116\ldots} \quad\text{isn't a byte}`}</TeX></div>
            <div className="flex flex-col gap-0.5 lg:gap-1">
                {t.shifts.map((i) => <BitLine key={`s${i}`} value={V << i} op={i === t.shifts[0] ? "" : "⊕"} label={`${hex(V)} shifted ${i}`} shift={i} len={8} delay={next()} />)}
                <div className="ml-5 lg:ml-6 border-t border-[#171717] my-0.5" />
                <BitLine value={t.product} op="=" label="spills past 8 bits" len={WIDTH} tone="result" delay={next()} />
                {folds.map((f, i) => (
                    <div key={i} className="flex flex-col gap-0.5 lg:gap-1">
                        <BitLine value={0x11b << f.r} op="⊕" label="fold" shift={f.r} len={9} tone="fold" delay={next()} />
                        <BitLine value={f.after} op="=" label={i === folds.length - 1 ? `${hex(V)} × ${hex(gfInverse(V))} = 1` : ""} len={f.after ? Math.max(8, 32 - Math.clz32(f.after)) : 8} tone="result" delay={next()} />
                    </div>
                ))}
            </div>
            <motion.div className="text-xs lg:text-sm text-[#70747d] text-center" initial={false} animate={{ opacity: 1 }} transition={{ delay: d + 0.3, duration: duration.base }}>
                Found by trying all 255 bytes, once, when the table is built
            </motion.div>
        </div>
    );
};

// Rows of a worked mix: the inverse, its rotated copies, optionally the constant, and the result
const MixRows = ({ withConstant }: { withConstant: boolean }) => {
    const r = recipe();
    const result = withConstant ? r.out : withoutConstant(r.b);
    const rows: { op: string; label: string; v: number; result?: boolean }[] = [
        { op: "", label: `inverse of ${hex(r.b)}`, v: r.rotations[0] },
        ...[1, 2, 3, 4].map((n) => ({ op: "⊕", label: `rotated ${n}`, v: r.rotations[n] })),
        ...(withConstant ? [{ op: "⊕", label: "constant", v: r.constant }] : []),
        { op: "=", label: withConstant ? `S(${hex(r.b)})` : "mixed", v: result, result: true },
    ];
    return (
        <div className="flex flex-col gap-1 lg:gap-1.5">
            {rows.map((row, i) => (
                <motion.div key={i} className="flex items-center gap-2 lg:gap-4" initial={false} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.15, duration: duration.fast }}>
                    <span className="text-[#70747d] text-sm lg:text-xl text-right w-4">{row.op}</span>
                    <span className={`${labelClass} !text-[9px] lg:!text-[11px] !tracking-[0.1em] text-right w-20 lg:w-32`}>{row.label}</span>
                    <span className={row.result ? "pt-1 lg:pt-1.5 border-t border-[#171717]" : ""}><Bits value={row.v} tone={row.result ? "cipher" : "plain"} /></span>
                    <span className={`font-mono text-xs lg:text-base ${row.result ? "text-[#171717]" : "text-[#70747d]"}`}>{hex(row.v)}</span>
                </motion.div>
            ))}
        </div>
    );
};

// The inverse of V as a ring of 8 bits. Output bit i lights up its five sources: itself and the four
// to its right, wrapping round. Cycles through the output bits; reduced motion holds bit 0.
const Rotate = () => {
    const reduced = useReducedMotion();
    const inv = gfInverse(V);
    const mixed = withoutConstant(V);
    const [i, setI] = useState(0);
    useEffect(() => {
        if (reduced) return;
        const t = setInterval(() => setI((n) => (n + 7) % 8), 1400);
        return () => clearInterval(t);
    }, [reduced]);

    const src = sources(i);
    const r = 62;
    // Written order clockwise from the top: bit 7, 6, … 0, so "to its right" is clockwise
    const at = (bit: number) => {
        const a = ((7 - bit) / 8) * 2 * Math.PI - Math.PI / 2;
        return { x: r * Math.cos(a), y: r * Math.sin(a) };
    };
    const bitOf = (v: number, k: number) => (v >> k) & 1;

    return (
        <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-12">
            <div className="flex flex-col items-center gap-2">
                <svg viewBox="-90 -90 180 180" className="w-36 lg:w-56" role="img" aria-label={`The bits of ${hex(inv)} on a ring: output bit ${i} is the XOR of bits ${src.join(", ")}`}>
                    <circle r={r} fill="none" stroke={color.faint} />
                    {Array.from({ length: 8 }, (_, k) => {
                        const p = at(k);
                        const on = src.includes(k);
                        const self = k === i;
                        return (
                            <g key={k}>
                                <motion.circle cx={p.x} cy={p.y} r={14} animate={{ fill: on ? color.ink : color.paper }} stroke={self ? color.red : on ? color.ink : color.faint} strokeWidth={self ? 2.5 : 1} transition={{ duration: duration.fast }} />
                                <motion.text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={14} fontFamily="monospace" animate={{ fill: on ? color.paper : color.ink }} transition={{ duration: duration.fast }}>{bitOf(inv, k)}</motion.text>
                                <text x={p.x * 1.38} y={p.y * 1.38 + 3} textAnchor="middle" fontSize={8} fill={color.muted}>{k}</text>
                            </g>
                        );
                    })}
                    <text y={-4} textAnchor="middle" fontSize={10} fill={color.muted}>bit {i} of the output</text>
                    <text y={14} textAnchor="middle" fontSize={13} fontFamily="monospace" fill={color.ink}>
                        {src.map((k) => bitOf(inv, k)).join("⊕")}={bitOf(mixed, i)}
                    </text>
                </svg>
                <span className="text-[10px] lg:text-xs text-[#70747d]">Inverse of {hex(V)} = {hex(inv)}, as a ring</span>
            </div>
            <MixRows withConstant={false} />
        </div>
    );
};

// Mixing n bits per column (the byte and n − 1 rotations): how many of the 256 outputs stay different. Even counts collide.
const OddCopies = () => (
    <div className="flex flex-col items-center gap-4 lg:gap-6 w-full max-w-md">
        <motion.div {...enter} className="text-sm lg:text-xl"><TeX>{String.raw`\text{2 bits per column:}\quad \mathtt{ff} \oplus \mathtt{ff} = \mathtt{00}, \quad \mathtt{00} \oplus \mathtt{00} = \mathtt{00}`}</TeX></motion.div>
        <div className="flex flex-col gap-1.5 lg:gap-2 w-full">
            {[1, 2, 3, 4, 5, 6].map((n, i) => {
                const left = survivors(n);
                const even = n % 2 === 0;
                return (
                    <div key={n} className="flex items-center gap-2 lg:gap-3">
                        <span className={`${labelClass} !text-[9px] lg:!text-[11px] !tracking-[0.1em] w-16 lg:w-20 text-right ${n === 5 ? "!text-[#171717]" : ""}`}>{n} {n === 1 ? "bit" : "bits"}</span>
                        <div className="flex-1 h-3 lg:h-4" style={{ background: color.wash }}>
                            <motion.div className="h-full" style={{ background: even ? color.red : color.ink }} initial={false} animate={{ width: `${(left / 256) * 100}%` }} transition={{ delay: 0.3 + i * 0.12, duration: duration.base, ease }} />
                        </div>
                        <span className="font-mono tabular-nums text-xs lg:text-sm w-14 lg:w-16" style={{ color: even ? color.red : color.ink }}>{left}{n === 5 ? " · AES" : ""}</span>
                    </div>
                );
            })}
        </div>
        <span className="text-xs lg:text-sm text-[#70747d] text-center">Different outputs out of 256, by bits per column · odd keeps them all</span>
    </div>
);

// The constant: 00 can't be moved by rotating and XORing, so 63 moves it
const Constant = () => (
    <div className="flex flex-col items-center gap-5 lg:gap-8">
        <motion.div {...enter} className="flex items-center gap-1 lg:gap-2">
            <Chip b={0x00} /><Step label="invert" /><Chip b={0x00} /><Step label="mix" /><Chip b={mixCopies(0, 5)} /><Step label="⊕ 63" /><Chip b={SBOX[0]} tone="cipher" />
        </motion.div>
        <MixRows withConstant />
        <motion.div {...enter} transition={{ ...enter.transition, delay: 1.2 }} className="text-xs lg:text-sm text-[#70747d] text-center">
            Without 63: 00 → 00 and c5 → c5 · with it: no byte stays put
        </motion.div>
    </div>
);
