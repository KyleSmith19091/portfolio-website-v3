import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Control } from "../figure";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { printable } from "../cells";
import { bitAt, flipBit, xor } from "@/lib/crypto-math/otp";
import { encode, hex } from "@/lib/crypto-math/plan-line";

type XorGridProps = {
    // The message to start from, and the pad page under it (same length)
    word: string;
    page: Uint8Array;
};

type Tone = "plain" | "secret" | "cipher";
type Spot = { row: number; bit: number } | null;

const BITS = [0, 1, 2, 3, 4, 5, 6, 7];

// Message ⊕ page = ciphertext, one byte per row. Click any message or page bit and the ciphertext bit
// below it follows. Hovering a bit lights up the same position in all three grids (linked focus).
export const XorGrid = ({ word, page: initialPage }: XorGridProps) => {
    const initialMessage = useMemo(() => encode(word), [word]);
    const [message, setMessage] = useState(initialMessage);
    const [page, setPage] = useState(initialPage);
    const [spot, setSpot] = useState<Spot>(null);
    const cipher = xor(message, page);
    const changed = message.some((b, i) => b !== initialMessage[i]) || page.some((b, i) => b !== initialPage[i]);

    const newPage = () => {
        const fresh = new Uint8Array(page.length);
        crypto.getRandomValues(fresh);
        setPage(fresh);
    };

    const grid = (bytes: Uint8Array, tone: Tone, onFlip?: (row: number, bit: number) => void) => (
        <div className="space-y-px lg:space-y-1">
            {Array.from(bytes, (b, row) => (
                <div key={row} className="flex gap-px lg:gap-1">
                    {BITS.map((bit) => {
                        const v = bitAt(b, bit);
                        const hot = spot?.row === row && spot.bit === bit;
                        const style = {
                            background: tone === "secret" ? color.ink : color.paper,
                            backgroundImage: tone === "cipher" ? hatchLight : undefined,
                            color: tone === "secret" ? color.paper : color.ink,
                            outline: hot ? `2px solid ${color.ink}` : tone === "plain" ? `1px solid ${color.faint}` : tone === "cipher" ? `1px solid ${color.faint}` : "none",
                            outlineOffset: hot ? 1 : -1,
                        };
                        const cls = `flex items-center justify-center w-[11px] h-[15px] lg:w-5 lg:h-6 font-mono text-[10px] lg:text-[13px] tabular-nums ${bit === 4 ? "ml-0.5 lg:ml-1" : ""}`;
                        const digit = (
                            <motion.span key={v} initial={{ opacity: 0, y: tone === "cipher" ? -6 : 0 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.fast, ease }}>
                                {v}
                            </motion.span>
                        );
                        return onFlip ? (
                            <button
                                key={bit}
                                type="button"
                                className={`${cls} cursor-none`}
                                style={style}
                                aria-label={`${tone === "plain" ? "Message" : "Page"} byte ${row + 1}, bit ${bit + 1}: ${v}. Flip`}
                                onClick={() => onFlip(row, bit)}
                                onMouseEnter={() => setSpot({ row, bit })}
                                onMouseLeave={() => setSpot(null)}
                                onFocus={() => setSpot({ row, bit })}
                                onBlur={() => setSpot(null)}
                            >
                                {digit}
                            </button>
                        ) : (
                            <span key={bit} className={cls} style={style} onMouseEnter={() => setSpot({ row, bit })} onMouseLeave={() => setSpot(null)}>{digit}</span>
                        );
                    })}
                </div>
            ))}
        </div>
    );

    const side = (bytes: Uint8Array, show: (b: number) => string, align: "left" | "right") => (
        <div className={`space-y-px lg:space-y-1 font-mono text-[10px] lg:text-sm text-[#70747d] ${align === "right" ? "text-left" : "text-right"}`}>
            {Array.from(bytes, (b, row) => <div key={row} className="h-[15px] lg:h-6 flex items-center justify-center w-3 lg:w-6">{show(b)}</div>)}
        </div>
    );

    const op = (s: string) => <span className="self-center text-sm lg:text-2xl text-[#70747d] px-0.5 lg:px-2">{s}</span>;

    return (
        <div className="flex flex-col items-center gap-4 lg:gap-8" aria-label={`Interactive XOR: ${word} XOR a pad page`}>
            <div className="flex items-end gap-1 lg:gap-2">
                <Column label="Message">
                    <div className="flex gap-1 lg:gap-2">
                        {side(message, (b) => printable(b), "left")}
                        {grid(message, "plain", (row, bit) => setMessage(flipBit(message, row, bit)))}
                    </div>
                </Column>
                {op("⊕")}
                <Column label="Page">{grid(page, "secret", (row, bit) => setPage(flipBit(page, row, bit)))}</Column>
                {op("=")}
                <Column label="Ciphertext">
                    <div className="flex gap-1 lg:gap-2">
                        {grid(cipher, "cipher")}
                        {side(cipher, hex, "right")}
                    </div>
                </Column>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
                <Control onClick={newPage}>New page</Control>
                <Control onClick={() => { setMessage(initialMessage); setPage(initialPage); }} disabled={!changed}>Reset</Control>
            </div>
        </div>
    );
};

const Column = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex flex-col items-center gap-2 lg:gap-3">
        <span className={`${labelClass} !text-[9px] lg:!text-xs`}>{label}</span>
        {children}
    </div>
);
