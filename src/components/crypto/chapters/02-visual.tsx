import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import Math from "../../math";
import { Arrow, Cells, Format } from "../cells";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { sealExhibit7 } from "@/lib/crypto-math/exhibit7";
import { PLAN_LINE, bin, encode, encryptLine, hex } from "@/lib/crypto-math/plan-line";

// Step indices of chapter 02's stage (kept in one place so text and visual stay in sync)
export const LINE = {
    byte: 0,
    line: 1,
    codes: 2,
    lock: 3,
    xor: 4,
    why: 5,
} as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

// One pinned visual for the whole chapter. The protagonist is one line of the plan, "VAULT OPENS 02:10":
// it arrives out of Exhibit 7's first byte and each character becomes a number. Then we ask how to turn
// those numbers into ciphertext, and meet XOR one bit at a time.
export const LineVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => {
        return {
            first: sealExhibit7()[0],
            bytes: encode(PLAN_LINE),
            chars: Array.from(PLAN_LINE),
            cipher: encryptLine(),
        };
    }, []);

    return (
        <AnimatePresence mode="wait">
            {step <= LINE.byte ? <OpenByte key="byte" byte={data.first} />
                : step <= LINE.lock ? <LineBody key="line" step={step} data={data} />
                : <XorTable key="xor" grouped={step >= LINE.why} />}
        </AnimatePresence>
    );
};

type LineData = {
    first: number;
    bytes: Uint8Array;
    chars: string[];
    cipher: Uint8Array;
};

const LineBody = ({ step, data }: { step: number; data: LineData }) => {
    const format: Format = step === LINE.codes || step === LINE.lock ? "dec" : "text";

    return (
        <motion.div className="w-full max-w-3xl" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration.slow, ease }}>
            <div className={`${labelClass} mb-3 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>

            <Cells chars={data.chars} bytes={data.bytes} format={format} label={`${PLAN_LINE}, shown as ${format}`} />

            {/* The missing piece: some way from these numbers to ciphertext */}
            <AnimatePresence initial={false}>
                {step === LINE.lock && (
                    <motion.div key="lock" {...enter} className="mt-3 lg:mt-6 flex flex-col items-center gap-1.5 lg:gap-3">
                        <Arrow />
                        <span className="inline-flex items-center px-3 py-1 lg:px-4 lg:py-1.5 font-mono text-base lg:text-2xl border-[1.5px] border-dashed border-[#171717]">?</span>
                        <Arrow />
                        <Cells chars={data.chars} bytes={data.cipher} format="hex" cipher compact label="The line as ciphertext" />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Below the line: the working for the current step */}
            <div className="mt-4 lg:mt-10 min-h-[3.5rem] flex justify-center">
                <AnimatePresence mode="wait">
                    <motion.div key={step} {...enter} className="text-center">
                        {working(step)}
                    </motion.div>
                </AnimatePresence>
            </div>
        </motion.div>
    );
};

const title = (step: number) => {
    switch (step) {
        case LINE.line: return "The plan · line 1";
        case LINE.codes: return "UTF-8 · one number per character";
        case LINE.lock: return "Plaintext → ? → ciphertext";
        default: return "";
    }
};

const working = (step: number): ReactNode => {
    switch (step) {
        case LINE.codes:
            return <Math>{String.raw`\text{V} \rightarrow 86 \qquad \text{A} \rightarrow 65 \qquad \text{space} \rightarrow 32`}</Math>;
        default:
            return null;
    }
};

// Every pair of bits: plan bit, key bit, result
const PAIRS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const;

// XOR's whole truth table. Grouped, the rows sort by result so each answer sits beside its two causes.
// Tones follow the visual grammar: plain = outlined, secret (key) = ink fill, cipher = hatch.
const XorTable = ({ grouped }: { grouped: boolean }) => {
    const bit = (v: number, tone: "plain" | "secret" | "cipher") => (
        <span
            className="inline-flex items-center justify-center w-9 h-11 lg:w-14 lg:h-16"
            style={{
                background: tone === "secret" ? color.ink : color.paper,
                color: tone === "secret" ? color.paper : color.ink,
                backgroundImage: tone === "cipher" ? hatchLight : undefined,
                outline: tone === "secret" ? "none" : `1px solid ${color.faint}`,
                outlineOffset: -1,
            }}
        >
            {v}
        </span>
    );
    const op = (s: string) => <span className="text-[#70747d] text-lg lg:text-3xl">{s}</span>;
    const row = ([a, b]: readonly [number, number]) => (
        <motion.div
            key={`${a}${b}`}
            layoutId={`xor-${a}${b}`}
            transition={{ layout: { duration: duration.base, ease } }}
            className="flex items-center gap-2 lg:gap-4 font-mono tabular-nums text-xl lg:text-4xl"
            aria-label={`${a} XOR ${b} = ${a ^ b}`}
        >
            {bit(a, "plain")}{op("⊕")}{bit(b, "secret")}{op("=")}{bit(a ^ b, "cipher")}
        </motion.div>
    );

    return (
        <motion.div className="flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.base, ease }}>
            <div className={`${labelClass} mb-6 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={String(grouped)} className="inline-block" {...enter}>{grouped ? "Every result · two ways to get it" : "XOR · ⊕ · one bit at a time"}</motion.span>
                </AnimatePresence>
            </div>

            {grouped ? (
                <div className="flex flex-col gap-6 lg:gap-10">
                    {[1, 0].map((out) => (
                        <div key={out} className="flex items-center gap-4 lg:gap-8">
                            <div className="flex flex-col gap-2 lg:gap-3">{PAIRS.filter(([a, b]) => (a ^ b) === out).map(row)}</div>
                            <motion.div
                                className="text-sm lg:text-base text-[#70747d] max-w-[8rem] lg:max-w-[11rem] border-l border-[#c4c7cc] pl-3 lg:pl-5 py-2"
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: duration.base, duration: duration.base, ease }}
                            >
                                A <span className="font-mono text-[#171717]">{out}</span> could come from a plan bit of 0 or of 1
                            </motion.div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col gap-2 lg:gap-3">
                    <div className={`${labelClass} !text-[9px] lg:!text-[11px] grid grid-cols-[2.25rem_1.5rem_2.25rem_1.5rem_2.25rem] lg:grid-cols-[3.5rem_2.5rem_3.5rem_2.5rem_3.5rem] gap-x-2 lg:gap-x-4 text-center`}>
                        <span>Plan</span><span /><span>Key</span><span /><span>Out</span>
                    </div>
                    {PAIRS.map(row)}
                </div>
            )}
        </motion.div>
    );
};

// Chapter 01's last frame, so the hand-off is seamless: Exhibit 7's first byte, opened up
const OpenByte = ({ byte }: { byte: number }) => (
    <motion.div className="flex flex-col items-center gap-6" exit={{ opacity: 0, scale: 0.4, transition: { duration: duration.fast } }}>
        <div className={labelClass}>Exhibit 7 · byte 1 of 116</div>
        <div className="flex items-baseline gap-4 font-mono text-3xl lg:text-5xl tabular-nums">
            <span className="px-2 py-1" style={{ backgroundImage: hatchLight, border: `1px solid ${color.faint}` }}>{hex(byte)}</span>
            <span className="text-[#70747d]">=</span>
            <span className="tracking-[0.15em]">{bin(byte)}</span>
        </div>
        <div className="font-mono text-lg text-[#70747d] tabular-nums">= {byte}</div>
    </motion.div>
);
