import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Control } from "../figure";
import { Stamp } from "../stamp";
import { printable } from "../cells";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { KEY, driverKeystream } from "@/lib/crypto-math/aes-demo";
import { gcmTag } from "@/lib/crypto-math/gcm";
import { DRIVER_IV, DRIVER_LINE, TARGETS, delta, openDriver, sealDriver } from "@/lib/crypto-math/integrity-demo";
import { bitAt, flipBit, xor } from "@/lib/crypto-math/otp";
import { hex } from "@/lib/crypto-math/plan-line";

type Tone = "plain" | "secret" | "cipher";
const BITS = [0, 1, 2, 3, 4, 5, 6, 7];

// Varga's side of the wire: the Driver's sealed line, one byte per row. Click any ciphertext bit to flip
// it, or let her rewrite the line from a guess. ctr: the Driver just decrypts, and every flipped bit comes
// out flipped. gcm: the Driver checks the 16-byte tag first and refuses anything that was touched.
export const TamperGrid = ({ mode }: { mode: "ctr" | "gcm" }) => {
    const sealed = useMemo(() => sealDriver(), []);
    const page = useMemo(() => driverKeystream(), []);
    const [c, setC] = useState(sealed.ciphertext);
    const [tag, setTag] = useState(sealed.tag);
    const [spot, setSpot] = useState<number | null>(null);

    const plain = xor(c, page);
    const original = xor(sealed.ciphertext, page);
    const expected = useMemo(() => gcmTag(KEY, DRIVER_IV, c), [c]);
    const opened = mode === "gcm" ? openDriver(c, tag) : plain;
    const rejected = opened === null;
    const touched = c.some((b, i) => b !== sealed.ciphertext[i]) || tag.some((b, i) => b !== sealed.tag[i]);

    const rewrite = (target: string) => {
        setC(xor(sealed.ciphertext, delta(DRIVER_LINE, target)));
        setTag(sealed.tag);
    };
    const reset = () => { setC(sealed.ciphertext); setTag(sealed.tag); };

    const grid = (bytes: Uint8Array, tone: Tone, ref?: Uint8Array, onFlip?: (row: number, bit: number) => void) => (
        <div className="space-y-px lg:space-y-1">
            {Array.from(bytes, (b, row) => (
                <div key={row} className="flex gap-px lg:gap-1">
                    {BITS.map((bit) => {
                        const v = bitAt(b, bit);
                        const red = ref ? v !== bitAt(ref[row], bit) : false;
                        const hot = spot === row * 8 + bit;
                        const style = {
                            background: red ? color.redWash : tone === "secret" ? color.ink : color.paper,
                            backgroundImage: tone === "cipher" && !red ? hatchLight : undefined,
                            color: red ? color.red : tone === "secret" ? color.paper : color.ink,
                            outline: hot ? `2px solid ${red ? color.red : color.ink}` : red ? `1px solid ${color.red}` : tone === "secret" ? "none" : `1px solid ${color.faint}`,
                            outlineOffset: hot ? 1 : -1,
                        };
                        const cls = `flex items-center justify-center w-[11px] h-[15px] lg:w-5 lg:h-6 font-mono text-[10px] lg:text-[13px] tabular-nums ${bit === 4 ? "ml-0.5 lg:ml-1" : ""}`;
                        const digit = (
                            <motion.span key={v} initial={{ opacity: 0, y: tone === "plain" ? -6 : 0 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.fast, ease }}>
                                {v}
                            </motion.span>
                        );
                        const hover = { onMouseEnter: () => setSpot(row * 8 + bit), onMouseLeave: () => setSpot(null) };
                        return onFlip ? (
                            <button key={bit} type="button" className={`${cls} cursor-none`} style={style} aria-label={`Ciphertext byte ${row + 1}, bit ${bit + 1}: ${v}. Flip`} onClick={() => onFlip(row, bit)} onFocus={hover.onMouseEnter} onBlur={hover.onMouseLeave} {...hover}>
                                {digit}
                            </button>
                        ) : (
                            <span key={bit} className={cls} style={style} {...hover}>{digit}</span>
                        );
                    })}
                </div>
            ))}
        </div>
    );

    const op = (s: string) => <span className="self-center text-sm lg:text-2xl text-[#70747d] px-0.5 lg:px-2">{s}</span>;

    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6" aria-label={`Bit-flip playground: Varga edits the Driver's ciphertext${mode === "gcm" ? " and the tag is checked" : ""}`}>
            <div className="flex items-end gap-1 lg:gap-2">
                <Column label="Varga sends">{grid(c, "cipher", sealed.ciphertext, (row, bit) => setC(flipBit(c, row, bit)))}</Column>
                {op("⊕")}
                <Column label="keystream">{grid(page, "secret")}</Column>
                {op("=")}
                <Column label="Driver reads">
                    <div className="relative">
                        {rejected && (
                            <motion.span className="absolute inset-0 z-10 flex items-center justify-center text-center text-[10px] lg:text-xs uppercase tracking-[0.15em] leading-relaxed" style={{ color: color.red }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: duration.fast, ease }}>
                                ✗ rejected<br />not decrypted
                            </motion.span>
                        )}
                        <motion.div className="relative flex gap-1 lg:gap-2" animate={{ opacity: rejected ? 0.04 : 1 }} transition={{ duration: duration.fast, ease }}>
                            {grid(plain, "plain", original)}
                            <div className="space-y-px lg:space-y-1 font-mono text-[10px] lg:text-sm">
                                {Array.from(plain, (b, row) => (
                                    <div key={row} className="h-[15px] lg:h-6 w-3 lg:w-5 flex items-center justify-center" style={{ color: b !== original[row] ? color.red : color.ink }}>{printable(b)}</div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </Column>
            </div>

            {mode === "gcm" && (
                <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-8">
                    <div className="space-y-1">
                        <TagRow label="tag sent" bytes={tag} reference={sealed.tag} onFlip={(i) => setTag(flipBit(tag, i, 7))} />
                        <TagRow label="expected" bytes={expected} reference={tag} />
                    </div>
                    <div className="w-36 flex justify-center">
                        <Stamp key={rejected ? "bad" : "ok"} show tone={rejected ? "red" : "ink"} tilt={rejected ? 3 : -4}>
                            {rejected ? "✗ Tampered" : "✓ Authentic"}
                        </Stamp>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap justify-center gap-2">
                {TARGETS.filter((t) => t !== DRIVER_LINE).map((t) => (
                    <Control key={t} tone="red" onClick={() => rewrite(t)}>→ {t}</Control>
                ))}
                <Control onClick={reset} disabled={!touched}>Reset</Control>
            </div>
        </div>
    );
};

// 16 tag bytes in hex. Bytes that differ from the reference are red; clickable rows flip a bit.
const TagRow = ({ label, bytes, reference, onFlip }: { label: string; bytes: Uint8Array; reference: Uint8Array; onFlip?: (i: number) => void }) => (
    <div className="flex items-center gap-2">
        <span className="w-12 lg:w-28 text-right text-[8px] lg:text-[11px] uppercase tracking-[0.12em] text-[#70747d] leading-tight">{label}</span>
        <span className="flex gap-px">
            {Array.from(bytes, (b, i) => {
                const red = b !== reference[i];
                const style = { color: red ? color.red : color.ink, background: red ? color.redWash : "transparent", outline: `1px solid ${red ? color.red : color.ink}`, outlineOffset: -1 };
                const cls = "w-[17px] lg:w-6 py-0.5 text-center font-mono text-[9px] lg:text-xs tabular-nums";
                return onFlip ? (
                    <button key={i} type="button" className={`${cls} cursor-none`} style={style} onClick={() => onFlip(i)} aria-label={`Tag byte ${i + 1}: ${hex(b)}. Flip its last bit`}>{hex(b)}</button>
                ) : (
                    <span key={i} className={cls} style={style}>{hex(b)}</span>
                );
            })}
        </span>
    </div>
);

const Column = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex flex-col items-center gap-2 lg:gap-3">
        <span className={`${labelClass} !text-[9px] lg:!text-xs whitespace-nowrap`}>{label}</span>
        {children}
    </div>
);
