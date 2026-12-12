import { motion } from "framer-motion";
import { color, ease, hatchLight, labelClass, stagger } from "./tokens";

export type ByteMode = "plain" | "secret" | "cipher";
export type ByteFormat = "hex" | "bin" | "ascii";

type ByteViewProps = {
    bytes: ArrayLike<number>;
    mode?: ByteMode;
    format?: ByteFormat;
    // Indices drawn as tampered (red)
    tampered?: Iterable<number>;
    // Indices to emphasise (e.g. the byte a step is talking about)
    highlight?: Iterable<number>;
    // Binary format only: click a bit to flip it
    onFlipBit?: (byteIndex: number, bit: number) => void;
    // Hex/ascii only: click a byte
    onByteClick?: (byteIndex: number) => void;
    label?: string;
};

const printable = (b: number) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : "·");

// A byte grid that follows the visual grammar: plain = bare, secret = ink fill, cipher = hatch, tampered = red
export const ByteView = ({ bytes, mode = "plain", format = "hex", tampered, highlight, onFlipBit, onByteClick, label }: ByteViewProps) => {
    const bad = new Set(tampered ?? []);
    const hot = new Set(highlight ?? []);
    const list = Array.from(bytes);

    return (
        <motion.div
            className="not-prose"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
        >
            {label && <div className={`mb-2 ${labelClass}`}>{label}</div>}
            <div className="flex flex-wrap gap-1 font-mono text-[13px] lg:text-sm tabular-nums">
                {list.map((b, i) => {
                    const isBad = bad.has(i);
                    const isHot = hot.has(i);
                    const style: React.CSSProperties =
                        isBad
                            ? { color: color.red, background: color.redWash, border: `1.5px solid ${color.red}` }
                            : mode === "secret"
                                ? { color: color.paper, background: color.ink, border: `1.5px solid ${color.ink}` }
                                : mode === "cipher"
                                    ? { color: color.ink, backgroundImage: hatchLight, border: `1px solid ${color.faint}` }
                                    : { color: color.ink, border: `1px solid ${isHot ? color.ink : color.faint}` };

                    return (
                        <motion.div
                            key={i}
                            className="flex items-center"
                            style={{ ...style, outline: isHot && !isBad ? `1.5px solid ${color.ink}` : undefined, outlineOffset: 1 }}
                            variants={{ hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }}
                            transition={{ duration: 0.4, delay: i * stagger.byte, ease }}
                        >
                            {format === "bin" ? (
                                <span className="flex px-1 py-0.5">
                                    {Array.from({ length: 8 }, (_, k) => {
                                        const bit = 7 - k;
                                        const on = (b >> bit) & 1;
                                        return (
                                            <button
                                                key={k}
                                                type="button"
                                                disabled={!onFlipBit}
                                                onClick={() => onFlipBit?.(i, bit)}
                                                className="w-[1.1ch] text-center enabled:hover:underline disabled:cursor-none"
                                                style={{ opacity: on ? 1 : 0.55 }}
                                            >
                                                {on}
                                            </button>
                                        );
                                    })}
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    disabled={!onByteClick}
                                    onClick={() => onByteClick?.(i)}
                                    className="px-1.5 py-0.5 min-w-[2.6ch] text-center"
                                >
                                    {format === "hex" ? b.toString(16).padStart(2, "0") : printable(b)}
                                </button>
                            )}
                        </motion.div>
                    );
                })}
            </div>
        </motion.div>
    );
};

export const utf8 = (s: string) => new TextEncoder().encode(s);
export const toHex = (bytes: ArrayLike<number>) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
