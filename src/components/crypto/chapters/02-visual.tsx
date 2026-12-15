import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import Math from "../../math";
import { Cells, Format } from "../cells";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { PLAN_LINE, encode } from "@/lib/crypto-math/plan-line";

// Step indices of chapter 02's stage (kept in one place so text and visual stay in sync)
export const LINE = {
    line: 0,
    codes: 1,
    lock: 2, // plaintext and ciphertext defined in text only: holds the codes view
    xor: 3,
} as const;

const enter = { initial: false, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

// One visual for the whole chapter, shown after each step. The protagonist is one line of the plan, "VAULT OPENS 02:10":
// each character becomes a number. Then we name plaintext and ciphertext
// and meet XOR one bit at a time.
export const LineVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => {
        return {
            bytes: encode(PLAN_LINE),
            chars: Array.from(PLAN_LINE),
        };
    }, []);

    return (
        <AnimatePresence mode="wait">
            {step <= LINE.lock ? <LineBody key="line" step={step} data={data} />
                : <XorTable key="xor" />}
        </AnimatePresence>
    );
};

type LineData = {
    bytes: Uint8Array;
    chars: string[];
};

const LineBody = ({ step, data }: { step: number; data: LineData }) => {
    const format: Format = step === LINE.codes || step === LINE.lock ? "dec" : "text";

    return (
        <motion.div className="w-full max-w-3xl" initial={false} animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration.slow, ease }}>
            <div className={`${labelClass} mb-3 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>

            <Cells chars={data.chars} bytes={data.bytes} format={format} label={`${PLAN_LINE}, shown as ${format}`} />

            {/* Below the line: the working for the current step */}
            <div className="mt-4 lg:mt-10 min-h-[3.5rem] flex justify-center">
                <AnimatePresence mode="wait">
                    <motion.div key={step === LINE.lock ? LINE.codes : step} {...enter} className="text-center">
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
        case LINE.codes:
        case LINE.lock: return "UTF-8 · one number per character";
        default: return "";
    }
};

const working = (step: number): ReactNode => {
    switch (step) {
        case LINE.codes:
        case LINE.lock:
            return <Math>{String.raw`\text{V} \rightarrow 86 \qquad \text{A} \rightarrow 65 \qquad \text{space} \rightarrow 32`}</Math>;
        default:
            return null;
    }
};

// Every pair of bits: plan bit, key bit, result
const PAIRS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const;

// XOR's whole truth table.
// Tones follow the visual grammar: plain = outlined, secret (key) = ink fill, cipher = hatch.
const XorTable = () => {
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
        <div
            key={`${a}${b}`}
            className="flex items-center gap-2 lg:gap-4 font-mono tabular-nums text-xl lg:text-4xl"
            aria-label={`${a} XOR ${b} = ${a ^ b}`}
        >
            {bit(a, "plain")}{op("⊕")}{bit(b, "secret")}{op("=")}{bit(a ^ b, "cipher")}
        </div>
    );

    return (
        <motion.div className="flex flex-col items-center" initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.base, ease }}>
            <div className={`${labelClass} mb-6 lg:mb-10 text-center h-4`}>XOR · ⊕ · one bit at a time</div>

            <div className="flex flex-col gap-2 lg:gap-3">
                <div className={`${labelClass} !text-[9px] lg:!text-[11px] grid grid-cols-[2.25rem_1.5rem_2.25rem_1.5rem_2.25rem] lg:grid-cols-[3.5rem_2.5rem_3.5rem_2.5rem_3.5rem] gap-x-2 lg:gap-x-4 text-center`}>
                    <span>Plan</span><span /><span>Key</span><span /><span>Out</span>
                </div>
                {PAIRS.map(row)}
            </div>
        </motion.div>
    );
};
