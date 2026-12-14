import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode, useEffect, useMemo, useState } from "react";
import TeX from "../../math";
import { BitmapView } from "../figures/bitmap";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { SBOX, gfInverse, mulTrace } from "@/lib/crypto-math/aes";
import type { Bitmap } from "@/lib/crypto-math/blueprint";
import { hex } from "@/lib/crypto-math/plan-line";
import { V, flipTest, linearityCheck, mixCopies, recipe, sources, substituted, survivors, twoTime, unsub, withoutConstant } from "@/lib/crypto-math/sbox-demo";

// Step indices of chapter 03's stage (kept in one place so text and visual stay in sync)
export const STEP = {
    one: 0,
    two: 1,
    intercept: 2,
    cancel: 3,
    rule: 4,
    linear: 5,
    substitute: 6,
    read: 7,
    test: 8,
    reverse: 9,
    flip: 10,
    trust: 11,
    invert: 12,
    bytes: 13,
    apply: 14,
    tells: 15,
    rotate: 16,
    odd: 17,
    constant: 18,
    sbox: 19,
    silhouette: 20,
} as const;

export const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

const x = (b: number) => String.raw`\mathtt{${hex(b)}}`;

// Steps that share a scene keep it mounted, so only what changes animates
const sceneFor = (step: number) =>
    step <= STEP.rule ? "pictures"
    : step === STEP.substitute || step === STEP.read ? "table"
    : step === STEP.sbox ? "table-final"
    : String(step);

const title = (step: number) => {
    switch (step) {
        case STEP.one: return "One drawing · one key";
        case STEP.two: return "Two drawings · the same key";
        case STEP.intercept: return "What Varga has";
        case STEP.cancel:
        case STEP.rule: return "c₁ ⊕ c₂ · the key cancels";
        case STEP.linear: return "Linear vs non-linear";
        case STEP.substitute: return "The S-box · 256 replacements";
        case STEP.read: return "Row 5 · column 6";
        case STEP.test: return "Testing the rule";
        case STEP.reverse: return "Rule 1 · it must undo";
        case STEP.flip: return "Rule 2 · small change in, big change out";
        case STEP.trust: return "Rule 3 · built from public maths";
        case STEP.invert: return "Step one · invert · why 1/x";
        case STEP.bytes: return "Multiplying bytes";
        case STEP.apply: return "Every byte → its inverse";
        case STEP.tells: return "Step two · mix the bits · why";
        case STEP.rotate: return "Each bit · XOR of five";
        case STEP.odd: return "Why five bits";
        case STEP.constant: return "The constant · 63";
        case STEP.sbox: return "The AES S-box";
        case STEP.silhouette: return "c₁ ⊕ c₂ · through the S-box";
        default: return "";
    }
};

// One pinned visual for the whole chapter: the two blueprints and the key cancelling, then the
// S-box, built up one idea per step, then the blueprints again.
export const CancelVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => ({ plain: twoTime(), sub: substituted() }), []);
    const scene = sceneFor(step);

    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
                <motion.div key={scene} className="w-full flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                    {scene === "pictures" && <Pictures step={step} data={data.plain} />}
                    {scene === "table" && <SboxGrid focus={step === STEP.read ? V : undefined} />}
                    {scene === "table-final" && <SboxGrid final />}
                    {step === STEP.linear && <Linear />}
                    {step === STEP.test && <Test />}
                    {step === STEP.reverse && <Reverse />}
                    {step === STEP.flip && <Flip />}
                    {step === STEP.trust && <Recipe />}
                    {step === STEP.invert && <InverseCurve />}
                    {step === STEP.bytes && <ByteMultiply />}
                    {step === STEP.apply && <Invert />}
                    {step === STEP.tells && <Tells />}
                    {step === STEP.rotate && <Rotate />}
                    {step === STEP.odd && <OddCopies />}
                    {step === STEP.constant && <Constant />}
                    {step === STEP.silhouette && <Silhouette data={data.sub} />}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

// ---- The blueprints ----

export const Pic = ({ bitmap, label, tone = "ink" }: { bitmap?: Bitmap; label: string; tone?: "ink" | "cipher" | "red" }) => (
    <div className="flex flex-col items-center gap-1.5 lg:gap-2 w-[5.5rem] sm:w-28 lg:w-44">
        <div className="w-full" style={{ outline: `1px solid ${color.faint}` }}>
            {bitmap ? (
                <BitmapView bitmap={bitmap} tone={tone} label={label} />
            ) : (
                <div className="w-full flex items-center justify-center font-mono text-xl lg:text-3xl text-[#70747d]" style={{ aspectRatio: "128 / 80", backgroundImage: hatchLight }}>?</div>
            )}
        </div>
        <span className={`${labelClass} !text-[9px] lg:!text-[11px] !tracking-[0.12em] text-center`}>{label}</span>
    </div>
);

export const Op = ({ children }: { children: ReactNode }) => <span className="pb-6 lg:pb-8 text-base lg:text-3xl text-[#70747d] px-0.5 lg:px-1">{children}</span>;

export const Row = ({ children }: { children: ReactNode }) => (
    <motion.div layout="position" {...enter} className="flex items-center gap-1 lg:gap-3">{children}</motion.div>
);

const Pictures = ({ step, data }: { step: number; data: ReturnType<typeof twoTime> }) => {
    const sealing = step <= STEP.two;
    const cancelled = step >= STEP.cancel;
    return (
        <div className="flex flex-col items-center gap-4 lg:gap-8">
            <AnimatePresence>
                {sealing && (
                    <Row key="m1">
                        <Pic bitmap={data.m1} label="Floor plan" /><Op>⊕</Op><Pic bitmap={data.k} label="Key" /><Op>=</Op><Pic bitmap={data.c1} label="c₁" tone="cipher" />
                    </Row>
                )}
                {step === STEP.two && (
                    <Row key="m2">
                        <Pic bitmap={data.m2} label="Escape route" /><Op>⊕</Op><Pic bitmap={data.k} label="Same key" /><Op>=</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" />
                    </Row>
                )}
                {!sealing && (
                    <Row key="varga">
                        <Pic bitmap={data.c1} label="c₁" tone="cipher" /><Op>⊕</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" /><Op>=</Op>
                        <Pic bitmap={cancelled ? data.overlay : undefined} label={cancelled ? "Both drawings" : "?"} tone="red" />
                    </Row>
                )}
                {cancelled && (
                    <motion.div key="eq" layout="position" {...enter} className="text-sm lg:text-xl text-center">
                        <TeX>{step === STEP.rule
                            ? String.raw`k \oplus k = \textcolor{${color.red}}{0} \qquad \text{so} \qquad c_1 \oplus c_2 = m_1 \oplus m_2`
                            : String.raw`c_1 \oplus c_2 = (m_1 \oplus k) \oplus (m_2 \oplus k) = m_1 \oplus m_2 \oplus \textcolor{${color.red}}{\cancel{k \oplus k}}`}
                        </TeX>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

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

// ---- Equations ----

export const Lines = ({ lines, note }: { lines: string[]; note?: ReactNode }) => (
    <div className="flex flex-col items-center gap-3 lg:gap-5 text-sm lg:text-2xl">
        {lines.map((l, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.35, duration: duration.base, ease }}>
                <TeX>{l}</TeX>
            </motion.div>
        ))}
        {note && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + lines.length * 0.35, duration: duration.base, ease }} className="mt-2 text-xs lg:text-sm text-[#70747d] text-center">
                {note}
            </motion.div>
        )}
    </div>
);

// The contrast the chapter turns on: the key beside the message cancels; the key inside a
// non-linear step (S, not yet named) doesn't
const Linear = () => (
    <div className="flex flex-col items-center gap-6 lg:gap-10">
        <motion.div {...enter} className="flex flex-col items-center gap-2 lg:gap-3">
            <span className={labelClass}>Key beside the message</span>
            <div className="text-sm lg:text-2xl"><TeX>{String.raw`c = m \oplus k \quad\Rightarrow\quad c_1 \oplus c_2 = m_1 \oplus m_2 \oplus \textcolor{${color.red}}{\cancel{k \oplus k}}`}</TeX></div>
        </motion.div>
        <motion.div {...enter} transition={{ ...enter.transition, delay: 0.6 }} className="flex flex-col items-center gap-2 lg:gap-3">
            <span className={labelClass}>Key inside a non-linear step</span>
            <div className="text-sm lg:text-2xl"><TeX>{String.raw`c = S(m \oplus k) \quad\Rightarrow\quad c_1 \oplus c_2 = S(m_1 \oplus k) \oplus S(m_2 \oplus k)`}</TeX></div>
            <span className="text-xs lg:text-sm text-[#70747d]">The two k&apos;s never meet, so nothing cancels</span>
        </motion.div>
    </div>
);

const Test = () => {
    const l = linearityCheck();
    return (
        <Lines
            lines={[
                String.raw`S(${x(l.a)} \oplus ${x(l.b)}) = S(${x(l.ab)}) = ${x(l.left)}`,
                String.raw`S(${x(l.a)}) \oplus S(${x(l.b)}) = ${x(l.sa)} \oplus ${x(l.sb)} = ${x(l.right)}`,
                String.raw`${x(l.left)} \textcolor{${color.red}}{\;\neq\;} ${x(l.right)}`,
                String.raw`c_1 \oplus c_2 = S(m_1 \oplus k) \oplus S(m_2 \oplus k)`,
            ]}
            note="Nothing to regroup, nothing cancels"
        />
    );
};

// ---- The S-box table ----

const SboxGrid = ({ focus, final }: { focus?: number; final?: boolean }) => {
    const row = focus === undefined ? -1 : focus >> 4;
    const col = focus === undefined ? -1 : focus & 15;
    const head = "text-[7px] lg:text-[11px] text-[#70747d] flex items-center justify-center font-mono";
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6">
            <div className="grid grid-cols-[repeat(17,minmax(0,1fr))] gap-px w-full max-w-[20rem] sm:max-w-md lg:max-w-xl" aria-label={focus === undefined ? "The AES S-box, 16 by 16" : `The S-box: row ${row.toString(16)}, column ${col.toString(16)} holds ${hex(SBOX[focus])}`}>
                <span />
                {Array.from({ length: 16 }, (_, c) => <span key={c} className={head} style={{ color: c === col ? color.ink : undefined }}>{c.toString(16)}</span>)}
                {Array.from({ length: 16 }, (_, r) => [
                    <span key={`h${r}`} className={head} style={{ color: r === row ? color.ink : undefined }}>{r.toString(16)}</span>,
                    ...Array.from({ length: 16 }, (_, c) => {
                        const i = r * 16 + c;
                        const hit = i === focus;
                        const lane = r === row || c === col;
                        return (
                            <motion.span
                                key={i}
                                className="aspect-square flex items-center justify-center font-mono tabular-nums text-[7px] sm:text-[9px] lg:text-[11px]"
                                initial={{ opacity: 0 }}
                                animate={{
                                    opacity: 1,
                                    backgroundColor: hit ? color.ink : lane ? color.wash : color.paper,
                                    color: hit ? color.paper : focus !== undefined && !lane ? color.faint : color.ink,
                                }}
                                transition={{ opacity: { delay: (r + c) * 0.015, duration: duration.fast }, default: { duration: duration.fast, ease } }}
                            >
                                {hex(SBOX[i])}
                            </motion.span>
                        );
                    }),
                ])}
            </div>
            <div className="text-xs lg:text-sm text-[#70747d] text-center h-5">
                {focus !== undefined ? <TeX>{String.raw`\text{V} = ${x(focus)} \;\rightarrow\; S(${x(focus)}) = ${x(SBOX[focus])}`}</TeX>
                    : final ? "No byte maps to itself · best XOR pattern: 4 in 256"
                    : "Row = first hex digit · column = second"}
            </div>
        </div>
    );
};

// ---- Rule 1: reversible ----

export const Chip = ({ b, tone = "plain" }: { b: number; tone?: "plain" | "cipher" }) => (
    <span className="inline-flex items-center justify-center font-mono tabular-nums text-lg lg:text-3xl px-2 py-1 lg:px-3 lg:py-1.5" style={{ outline: `1px solid ${color.faint}`, backgroundImage: tone === "cipher" ? hatchLight : undefined }}>
        {hex(b)}
    </span>
);

export const Step = ({ label }: { label: string }) => (
    <span className="flex flex-col items-center text-[#70747d] px-1 lg:px-3">
        <span className="text-[9px] lg:text-[11px] uppercase tracking-[0.15em]">{label}</span>
        <span className="text-base lg:text-2xl leading-none">→</span>
    </span>
);

const Reverse = () => {
    const out = SBOX[V];
    return (
        <div className="flex flex-col items-center gap-5 lg:gap-8">
            <motion.div {...enter} className="flex items-center"><Chip b={V} /><Step label="S" /><Chip b={out} tone="cipher" /></motion.div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 0.5 }} className="flex items-center"><Chip b={out} tone="cipher" /><Step label="S⁻¹" /><Chip b={unsub(out)} /></motion.div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 1 }} className="text-xs lg:text-sm text-[#70747d]">256 inputs · 256 different outputs · nothing is lost</motion.div>
        </div>
    );
};

// ---- Rule 2: one flipped bit ----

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

const Flip = () => {
    const f = flipTest();
    const panel = (name: string, out: number, out2: number, flips: number, delay: number) => (
        <motion.div {...enter} transition={{ ...enter.transition, delay }} className="flex flex-col items-center gap-2 lg:gap-3">
            <span className={labelClass}>{name}</span>
            <div className="grid grid-cols-[auto_auto] items-center gap-x-2 lg:gap-x-3 gap-y-1.5 lg:gap-y-2">
                <span className="text-[10px] lg:text-xs text-[#70747d] font-mono">{hex(f.b)}</span><Bits value={f.b} />
                <span className="text-[10px] lg:text-xs text-[#70747d] font-mono">{hex(f.b2)}</span><Bits value={f.b2} against={f.b} />
                <span /><span className="text-center text-[#70747d]">↓</span>
                <span className="text-[10px] lg:text-xs text-[#70747d] font-mono">{hex(out)}</span><Bits value={out} tone="cipher" />
                <span className="text-[10px] lg:text-xs text-[#70747d] font-mono">{hex(out2)}</span><Bits value={out2} against={out} tone="cipher" />
            </div>
            <span className="text-xs lg:text-sm" style={{ color: flips > 1 ? color.ink : color.red }}>{flips} of 8 output bits flip</span>
        </motion.div>
    );
    return (
        <div className="flex flex-wrap justify-center gap-8 lg:gap-16">
            {panel("XOR with the key", f.xorOut, f.xorOut2, f.xorFlips, 0)}
            {panel("S-box", f.sOut, f.sOut2, f.sFlips, 0.4)}
        </div>
    );
};

// ---- Rule 3: the recipe, then each step ----

const Recipe = () => {
    const r = recipe();
    return (
        <div className="flex flex-col items-center gap-5 lg:gap-8">
            <motion.div {...enter} className="flex items-center">
                <Chip b={r.b} /><Step label="invert" /><Chip b={r.inv} /><Step label="mix bits" /><Chip b={r.out} tone="cipher" />
            </motion.div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 0.6 }} className="text-xs lg:text-sm text-[#70747d]">The same two steps, run on all 256 bytes, fill in the whole table</motion.div>
        </div>
    );
};

const Invert = () => {
    const size = 256;
    const marks = [V, V + 1, V + 2];
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6 w-full">
            <div className="text-sm lg:text-2xl"><TeX>{String.raw`${x(V)} \;\rightarrow\; ${x(gfInverse(V))}`}</TeX></div>
            <svg viewBox={`-14 -6 ${size + 20} ${size + 20}`} className="w-48 sm:w-60 lg:w-96" role="img" aria-label="Every byte plotted against its inverse: the points scatter with no visible pattern">
                <rect x={0} y={0} width={size} height={size} fill="none" stroke={color.faint} />
                {Array.from({ length: 256 }, (_, b) => (
                    <motion.circle key={b} cx={b + 0.5} cy={size - gfInverse(b) - 0.5} r={1.6} fill={color.ink} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + b * 0.004, duration: duration.fast }} />
                ))}
                {marks.map((b, i) => (
                    <motion.g key={b} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 + i * 0.25, duration: duration.fast }}>
                        <circle cx={b + 0.5} cy={size - gfInverse(b) - 0.5} r={5} fill="none" stroke={color.red} strokeWidth={1.5} />
                        <text x={b + 9} y={size - gfInverse(b) + 3} fontSize={10} fill={color.red} fontFamily="monospace">{hex(b)}→{hex(gfInverse(b))}</text>
                    </motion.g>
                ))}
                <text x={size / 2} y={size + 12} fontSize={9} fill={color.muted} textAnchor="middle">byte</text>
                <text x={-6} y={size / 2} fontSize={9} fill={color.muted} textAnchor="middle" transform={`rotate(-90 -6 ${size / 2})`}>inverse</text>
            </svg>
            <div className="text-xs lg:text-sm text-[#70747d] text-center">Neighbours land far apart</div>
        </div>
    );
};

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
                <motion.polyline points={curve} fill="none" stroke={color.ink} strokeWidth={1.5} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: duration.slow, ease }} />
                {marks.map((m, i) => (
                    <motion.g key={m.v} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.3, duration: duration.fast }}>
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
    <motion.div className="flex items-center gap-2 lg:gap-3" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay, duration: duration.fast, ease }}>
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
            <motion.div className="text-xs lg:text-sm text-[#70747d] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d + 0.3, duration: duration.base }}>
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
                <motion.div key={i} className="flex items-center gap-2 lg:gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.15, duration: duration.fast }}>
                    <span className="text-[#70747d] text-sm lg:text-xl text-right w-4">{row.op}</span>
                    <span className={`${labelClass} !text-[9px] lg:!text-[11px] !tracking-[0.1em] text-right w-20 lg:w-32`}>{row.label}</span>
                    <span className={row.result ? "pt-1 lg:pt-1.5 border-t border-[#171717]" : ""}><Bits value={row.v} tone={row.result ? "cipher" : "plain"} /></span>
                    <span className={`font-mono text-xs lg:text-base ${row.result ? "text-[#171717]" : "text-[#70747d]"}`}>{hex(row.v)}</span>
                </motion.div>
            ))}
        </div>
    );
};

// What inversion gives away: two bytes that don't move, and one rule every byte obeys
const Tells = () => (
    <div className="flex flex-col items-center gap-5 lg:gap-8">
        {[0x00, 0x01].map((b, i) => (
            <motion.div key={b} {...enter} transition={{ ...enter.transition, delay: i * 0.3 }} className="flex items-center gap-2 lg:gap-3">
                <Chip b={b} /><Step label="invert" /><Chip b={gfInverse(b)} />
                <span className="text-xs lg:text-sm text-[#d7261e] pl-2">stays put</span>
            </motion.div>
        ))}
        <motion.div {...enter} transition={{ ...enter.transition, delay: 0.7 }} className="flex flex-col items-center gap-1 lg:gap-2">
            <span className="text-sm lg:text-2xl"><TeX>{String.raw`x \cdot x^{-1} = 1 \quad \text{for every byte}`}</TeX></span>
            <span className="text-xs lg:text-sm text-[#70747d]">One tidy equation, true in every S-box of the cipher</span>
        </motion.div>
    </div>
);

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
                            <motion.div className="h-full" style={{ background: even ? color.red : color.ink }} initial={{ width: 0 }} animate={{ width: `${(left / 256) * 100}%` }} transition={{ delay: 0.3 + i * 0.12, duration: duration.base, ease }} />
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
