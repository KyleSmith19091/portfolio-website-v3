import { AnimatePresence, motion } from "framer-motion";
import { ScrambleText } from "./scramble-text";
import { color, duration, ease, hatchLight } from "./tokens";
import { bin, hex } from "@/lib/crypto-math/plan-line";

// Shared by chapters 02 and 03: a line of the plan as a row of cells, one per byte.

export type Format = "text" | "dec" | "hex" | "bin";

// A row under the main one (chapter 03 stacks the page, the ciphertext and decoys under the line).
// secret = ink fill (a pad page), cipher = hatch, plain = readable bytes.
export type CellRow = {
    key: string;
    bytes: Uint8Array;
    tone: "secret" | "cipher" | "plain";
    format?: Exclude<Format, "dec">;
};

export const printable = (b: number) => (b >= 0x21 && b < 0x7f ? String.fromCharCode(b) : b === 0x20 ? "␣" : "·");

type CellsProps = {
    chars: string[];
    bytes: Uint8Array;
    format: Format;
    cipher?: boolean;
    focus?: number;
    // Extra rows under each byte, in order
    rows?: CellRow[];
    // Character caption at the bottom of each cell (default: shown for plain number formats)
    caption?: boolean;
    // Smaller main row, so several rows fit (chapter 03)
    compact?: boolean;
    label?: string;
};

// The same cells change what they show (letter → number → hex → bits → ciphertext) so the reader
// watches one object transform rather than a sequence of slides.
export const Cells = ({ chars, bytes, format, cipher, focus, rows = [], caption, compact, label }: CellsProps) => {
    const text = format === "text";
    const small = format === "bin" || compact;
    const showCaption = caption ?? (!text && !cipher);
    return (
        <div
            className={`flex flex-wrap justify-center ${text ? "gap-x-[0.06em]" : small ? "gap-x-2 gap-y-2 lg:gap-x-4 lg:gap-y-5" : "gap-x-1.5 gap-y-2 lg:gap-x-3 lg:gap-y-4"}`}
            aria-label={label}
        >
            {chars.map((ch, i) => {
                const b = bytes[i];
                const value = format === "dec" ? String(b) : format === "hex" ? hex(b) : format === "bin" ? bin(b) : ch;
                const hot = focus === i;
                return (
                    <motion.div key={i} layout="position" transition={{ layout: { duration: duration.base, ease } }} className="flex flex-col items-center">
                        <motion.span
                            className={`relative block ${text ? "text-3xl lg:text-6xl tracking-tight" : "font-mono tabular-nums"} ${small ? "text-[11px] lg:text-base px-1" : !text ? "text-base lg:text-3xl px-1 lg:px-1.5" : ""}`}
                            style={{
                                minWidth: text && ch === " " ? "0.3em" : undefined,
                                backgroundImage: cipher ? hatchLight : undefined,
                                outline: cipher ? `1px solid ${color.faint}` : hot ? `1.5px solid ${color.ink}` : "1.5px solid transparent",
                                outlineOffset: cipher ? 0 : 2,
                                transition: "outline-color 0.4s",
                            }}
                        >
                            <AnimatePresence mode="popLayout" initial={false}>
                                <motion.span
                                    key={value + (cipher ? "c" : "")}
                                    className="inline-block whitespace-pre"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: duration.fast, ease, delay: i * 0.02 }}
                                >
                                    {cipher ? <Scrambled value={value} bin={format === "bin"} delay={0.1 + i * 0.03} /> : format === "bin" ? <Nibbles bits={value} /> : value}
                                </motion.span>
                            </AnimatePresence>
                        </motion.span>

                        <AnimatePresence initial={false}>
                            {rows.map((row, r) => (
                                <Row key={row.key} row={row} byte={row.bytes[i]} delay={0.2 + i * 0.03 + r * 0.1} />
                            ))}
                        </AnimatePresence>

                        {showCaption && (
                            <span className={`mt-1 text-[10px] lg:text-xs leading-none lg:leading-normal text-[#70747d] h-3 lg:h-4 ${rows.length ? "hidden lg:block" : ""}`}>{ch === " " ? "␣" : ch}</span>
                        )}
                    </motion.div>
                );
            })}
        </div>
    );
};

const Row = ({ row, byte, delay }: { row: CellRow; byte: number; delay: number }) => {
    const format = row.format ?? "bin";
    const value = format === "bin" ? bin(byte) : format === "hex" ? hex(byte) : printable(byte);
    const style =
        row.tone === "secret" ? { background: color.ink, color: color.paper }
        : row.tone === "cipher" ? { backgroundImage: hatchLight, outline: `1px solid ${color.faint}`, outlineOffset: -1 }
        : {};
    return (
        <motion.span
            layout="position"
            className="mt-0.5 lg:mt-1 block font-mono tabular-nums text-[11px] lg:text-base px-1 text-center min-w-[1.6em]"
            style={style}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            transition={{ duration: duration.base, ease, delay, layout: { duration: duration.base, ease } }}
        >
            {row.tone === "cipher" ? (
                <Scrambled value={value} bin={format === "bin"} delay={delay} />
            ) : format === "bin" ? <Nibbles bits={value} /> : value}
        </motion.span>
    );
};

// Ciphertext settling out of noise; bits keep their nibble gap so columns stay aligned
const Scrambled = ({ value, bin, delay }: { value: string; bin: boolean; delay: number }) =>
    bin ? (
        <>
            <ScrambleText text={value.slice(0, 4)} active duration={0.5} delay={delay} />
            <span className="inline-block w-[0.3em]" />
            <ScrambleText text={value.slice(4)} active duration={0.5} delay={delay + 0.1} />
        </>
    ) : (
        <ScrambleText text={value} active duration={0.5} delay={delay} />
    );

export const Nibbles = ({ bits }: { bits: string }) => (
    <>
        {bits.slice(0, 4)}
        <span className="inline-block w-[0.3em]" />
        {bits.slice(4)}
    </>
);

export const Arrow = () => <span aria-hidden className="block h-3 lg:h-6 w-px bg-[#171717]" />;
