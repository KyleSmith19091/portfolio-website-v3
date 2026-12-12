import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import Math from "../../math";
import { RoleGlyph } from "../glyph";
import { Arrow, Cells, Format } from "../cells";
import { KeyChip } from "../key-chip";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { sealExhibit7 } from "@/lib/crypto-math/exhibit7";
import {
    LINE_KEY, PLAN_LINE, VARGA_GUESS, bin, decryptLine, encode, encryptLine, hex, nibbles, padPage, toBigInt,
} from "@/lib/crypto-math/plan-line";

// Step indices of chapter 02's stage (kept in one place so text and visual stay in sync)
export const LINE = {
    byte: 0,
    line: 1,
    codes: 2,
    hex: 3,
    bits: 4,
    number: 5,
    plaintext: 6,
    cipher: 7,
    key: 8,
    handoff: 9,
} as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };
const printable = (b: number) => (b >= 0x21 && b < 0x7f ? String.fromCharCode(b) : "·");

// One pinned visual for the whole chapter. The protagonist is one line of the plan, "VAULT OPENS 02:10":
// it arrives out of Exhibit 7's first byte, is taken apart into numbers, hex and bits, fuses into one
// big integer, then goes through a cipher. It ends with its bits laid over a page of random bits (→ chapter 03).
export const LineVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => {
        const bytes = encode(PLAN_LINE);
        const cipher = encryptLine();
        return {
            first: sealExhibit7()[0],
            bytes,
            chars: Array.from(PLAN_LINE),
            number: toBigInt(bytes).toString(),
            cipher,
            guess: decryptLine(cipher, VARGA_GUESS),
            page: padPage(bytes.length),
        };
    }, []);

    return (
        <AnimatePresence mode="wait">
            {step <= LINE.byte ? <OpenByte key="byte" byte={data.first} /> : <LineBody key="line" step={step} data={data} />}
        </AnimatePresence>
    );
};

type LineData = {
    first: number;
    bytes: Uint8Array;
    chars: string[];
    number: string;
    cipher: Uint8Array;
    guess: Uint8Array;
    page: Uint8Array;
};

const LineBody = ({ step, data }: { step: number; data: LineData }) => {
    const format: Format = step === LINE.codes ? "dec" : step === LINE.hex ? "hex" : step === LINE.bits || step === LINE.handoff ? "bin" : "text";
    const ciphered = step === LINE.cipher || step === LINE.key;
    const focus = step === LINE.hex || step === LINE.bits ? 0 : undefined;

    return (
        <motion.div className="w-full max-w-3xl" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration.slow, ease }}>
            <div className={`${labelClass} mb-3 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>

            {/* Above the line: the plaintext and the cipher it goes through */}
            <AnimatePresence initial={false}>
                {ciphered && (
                    <motion.div key="machine" layout="position" {...enter} className="mb-3 lg:mb-6 flex flex-col items-center gap-1.5 lg:gap-3">
                        <div className="text-base lg:text-2xl tracking-tight">{PLAN_LINE}</div>
                        <Arrow />
                        <div className="flex flex-wrap items-center justify-center gap-2 lg:gap-3">
                            <span className="inline-flex items-center px-2 py-1 lg:px-3 lg:py-1.5 text-[10px] lg:text-xs uppercase tracking-[0.15em] border-[1.5px] border-[#171717]">
                                Cipher · AES-256 · public
                            </span>
                            <AnimatePresence>
                                {step === LINE.key && (
                                    <motion.span key="key" className="inline-flex items-center gap-3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: duration.base, ease }}>
                                        <span className="text-[#70747d]">+</span>
                                        <KeyChip kind="shared" role="architect" with="insider" label="Key" hex={Array.from(LINE_KEY, hex).join("")} />
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </div>
                        <Arrow />
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
                {step === LINE.number ? (
                    <motion.div key="number" layout="position" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: duration.base, ease }} className="text-center space-y-4">
                        <div className="font-mono tabular-nums text-xl lg:text-4xl leading-snug break-all">{data.number}</div>
                        <div className="text-sm text-[#70747d]">{data.number.length} digits · “{PLAN_LINE}”</div>
                    </motion.div>
                ) : (
                    <motion.div key="cells" layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                        <Cells
                            chars={data.chars}
                            bytes={ciphered ? data.cipher : data.bytes}
                            format={ciphered ? "hex" : format}
                            cipher={ciphered}
                            focus={focus}
                            rows={step === LINE.handoff ? [{ key: "page", bytes: data.page, tone: "secret" }] : undefined}
                            label={ciphered ? "The line encrypted" : `${PLAN_LINE}, shown as ${format}`}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Below the line: the working for the current step */}
            <div className="mt-4 lg:mt-10 min-h-[3.5rem] flex justify-center">
                <AnimatePresence mode="wait">
                    <motion.div key={step} {...enter} className="text-center">
                        {working(step, data.bytes[0], data.guess)}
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
        case LINE.hex: return "Hexadecimal · base 16";
        case LINE.bits: return "Binary · base 2";
        case LINE.number: return "The whole line, as one number";
        case LINE.plaintext: return "Plaintext";
        case LINE.cipher:
        case LINE.key: return "Ciphertext · what Varga sees";
        case LINE.handoff: return "The plan · and a page of random bits";
        default: return "";
    }
};

const working = (step: number, v: number, guess: Uint8Array): ReactNode => {
    const n = nibbles(v);
    switch (step) {
        case LINE.codes:
            return <Math>{String.raw`\text{V} \rightarrow 86 \qquad \text{A} \rightarrow 65 \qquad \text{space} \rightarrow 32`}</Math>;
        case LINE.hex:
            return <Math>{String.raw`${v} = ${n.hi} \times 16 + ${n.lo} \;\;\rightarrow\;\; \mathtt{${hex(v)}}`}</Math>;
        case LINE.bits:
            return (
                <div className="space-y-2 text-sm lg:text-base">
                    <Math>{String.raw`\mathtt{${n.hi.toString(16)}} = ${n.hiBits} \qquad \mathtt{${n.lo.toString(16)}} = ${n.loBits} \;\;\rightarrow\;\; ${n.hiBits}\,${n.loBits}`}</Math>
                    <div className="text-sm text-[#70747d]">17 bytes × 8 = 136 bits</div>
                </div>
            );
        case LINE.key:
            return (
                <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2 text-sm" style={{ color: color.red }}>
                        <RoleGlyph role="varga" size={11} /> Same cipher, Varga&apos;s guess at the key:
                    </div>
                    <div className="font-mono text-base lg:text-xl tracking-[0.2em] text-[#70747d]">{Array.from(guess, printable).join("")}</div>
                </div>
            );
        default:
            return null;
    }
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
