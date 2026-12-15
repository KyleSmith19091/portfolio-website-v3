import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import TeX from "../../math";
import { BitmapView } from "../figures/bitmap";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { SBOX } from "@/lib/crypto-math/aes";
import type { Bitmap } from "@/lib/crypto-math/blueprint";
import { hex } from "@/lib/crypto-math/plan-line";
import { V, twoTime } from "@/lib/crypto-math/sbox-demo";

// Step indices of chapter 03's stage (kept in one place so text and visual stay in sync)
export const STEP = {
    intro: 0,
    scene: 1,
    cancel: 2,
    linear: 3,
    table: 4,
} as const;

export const enter = { initial: false, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

export const x = (b: number) => String.raw`\mathtt{${hex(b)}}`;

// Steps without their own figure (figure: false in the chapter) run on into the next step's scene
const sceneFor = (step: number) => (step <= STEP.cancel ? "pictures" : "table");

const title = (step: number) => (sceneFor(step) === "pictures" ? "Two drawings · one key" : "The S-box · row 5 · column 6");

// The visual for chapter 03: the key cancelling in one figure, then the S-box as a lookup table
export const CancelVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => twoTime(), []);
    const scene = sceneFor(step);

    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
                <motion.div key={scene} className="w-full flex flex-col items-center" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                    {scene === "pictures" && <Pictures data={data} />}
                    {scene === "table" && <SboxGrid focus={V} />}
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

// Both drawings sealed with one key, then Varga's XOR of the two ciphertexts. Rows arrive in turn;
// the crossed-out k ⊕ k underneath is the only working shown.
const Pictures = ({ data }: { data: ReturnType<typeof twoTime> }) => {
    const at = (i: number) => ({ ...enter, transition: { ...enter.transition, delay: i * 0.7 } });
    const row = "flex items-center gap-1 lg:gap-3";
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6">
            <motion.div {...at(0)} className={row}>
                <Pic bitmap={data.m1} label="Floor plan" /><Op>⊕</Op><Pic bitmap={data.k} label="Key" /><Op>=</Op><Pic bitmap={data.c1} label="c₁" tone="cipher" />
            </motion.div>
            <motion.div {...at(1)} className={row}>
                <Pic bitmap={data.m2} label="Escape route" /><Op>⊕</Op><Pic bitmap={data.k} label="Same key" /><Op>=</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" />
            </motion.div>
            <motion.div {...at(2)} className={`${row} pt-3 lg:pt-6 border-t border-[#c4c7cc]`}>
                <Pic bitmap={data.c1} label="c₁" tone="cipher" /><Op>⊕</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" /><Op>=</Op><Pic bitmap={data.overlay} label="Both drawings" tone="red" />
            </motion.div>
            <motion.div {...at(3)} className="text-xs lg:text-lg text-center">
                <TeX>{String.raw`c_1 \oplus c_2 = m_1 \oplus m_2 \oplus \textcolor{${color.red}}{\cancel{k \oplus k}}`}</TeX>
            </motion.div>
        </div>
    );
};

// ---- The S-box table ----

const SboxGrid = ({ focus }: { focus?: number }) => {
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
                                initial={false}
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
                    : "Row = first hex digit · column = second"}
            </div>
        </div>
    );
};

// ---- Small pieces ----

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

