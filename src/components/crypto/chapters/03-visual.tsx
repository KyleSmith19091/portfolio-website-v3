import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode, useEffect, useMemo, useState } from "react";
import TeX from "../../math";
import { RoleGlyph } from "../glyph";
import { KeyChip } from "../key-chip";
import { Stamp } from "../stamp";
import { Cells, CellRow, printable } from "../cells";
import { BitmapView } from "../figures/bitmap";
import { XorGrid } from "../figures/xor-grid";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { LINE_KEY, PLAN_LINE, bin, decode, hex } from "@/lib/crypto-math/plan-line";
import { BOOK_PAGES, DECOY_LINE, PAGE_1, PLAN_BYTES, bitAt, bookUsage, otpCipher, pageBits, pageFor } from "@/lib/crypto-math/otp";
import { blueprintBytes, blueprintPage, escapeRoute, floorPlan, xorBitmap, xorBitmaps } from "@/lib/crypto-math/blueprint";

// Step indices of chapter 03's stage (kept in one place so text and visual stay in sync)
export const PAD = {
    book: 0,
    byte: 1,
    line: 2,
    decrypt: 3,
    play: 4,
    decoy: 5,
    onePage: 6,
    uniform: 7,
    perfect: 8,
    runOut: 9,
    reuse: 10,
    overlay: 11,
    handoff: 12,
} as const;

// What the notebook has to pay for. Sizes in bytes; the floor plan is the real blueprint below.
export const BOOK_MESSAGES = [
    { label: "Plan, line 1", bytes: PLAN_LINE.length },
    { label: "Floor plan", bytes: blueprintBytes },
    { label: "Guard rota", bytes: 14_800 },
    { label: "Photo of the vault door", bytes: 2_400_000 },
];

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

// One pinned visual for the whole chapter. It opens on chapter 02's last frame (the plan's bits over
// page 1), XORs them into a ciphertext and back, lets the reader flip bits, shows a second page that
// "decrypts" the same ciphertext to a decoy, burns through the notebook, then reuses a page on two
// blueprints. It ends on the floor plan and one short key (→ chapter 04).
export const PadVisual = ({ step }: { step: number }) => {
    const group =
        step <= PAD.book || step === PAD.line || step === PAD.decrypt ? "line"
        : step === PAD.byte ? "byte"
        : step === PAD.play ? "play"
        : step <= PAD.perfect ? "decoy"
        : step === PAD.runOut ? "book"
        : step <= PAD.overlay ? "twotime"
        : "handoff";

    return (
        <div className="w-full max-w-3xl">
            <div className={`${labelClass} mb-3 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>
            <AnimatePresence mode="wait" initial={false}>
                <motion.div key={group} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                    {group === "line" && <LineXor step={step} />}
                    {group === "byte" && <ByteXor />}
                    {group === "play" && <XorGrid word={PLAN_LINE.slice(0, 5)} page={PAGE_1.slice(0, 5)} />}
                    {group === "decoy" && <Decoy step={step} />}
                    {group === "book" && <Notebook />}
                    {group === "twotime" && <TwoTime overlay={step === PAD.overlay} />}
                    {group === "handoff" && <FloorPlanAndKey />}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

const title = (step: number) => {
    switch (step) {
        case PAD.book: return "The plan · and a page of random bits";
        case PAD.byte: return "One byte · V ⊕ page";
        case PAD.line: return "Plan ⊕ page = ciphertext";
        case PAD.decrypt: return "Ciphertext ⊕ page = plan";
        case PAD.play: return "Click any bit";
        case PAD.decoy:
        case PAD.onePage:
        case PAD.uniform:
        case PAD.perfect: return "Varga's ciphertext · two explanations";
        case PAD.runOut: return `The notebook · ${BOOK_PAGES} pages of 1 KB`;
        case PAD.reuse: return "Two drawings · one page, used twice";
        case PAD.overlay: return "Varga lays one ciphertext over the other";
        case PAD.handoff: return "The floor plan · and one short key";
        default: return "";
    }
};

// The line as cells. Book: chapter 02's last frame (plan bits over page bits). Line: a third, hatched
// row appears: the ciphertext. Decrypt: the ciphertext moves to the top and the plan comes back out.
const LineXor = ({ step }: { step: number }) => {
    const cipher = useMemo(() => otpCipher(), []);
    const chars = Array.from(PLAN_LINE);
    const page: CellRow = { key: "page", bytes: PAGE_1, tone: "secret" };
    const decrypt = step === PAD.decrypt;
    const rows: CellRow[] =
        step === PAD.line ? [page, { key: "cipher", bytes: cipher, tone: "cipher" }]
        : decrypt ? [page, { key: "plan", bytes: PLAN_BYTES, tone: "plain" }]
        : [page];

    return (
        <div>
            <Cells
                chars={chars}
                bytes={decrypt ? cipher : PLAN_BYTES}
                format="bin"
                cipher={decrypt}
                rows={rows}
                caption
                label={decrypt ? "Ciphertext XOR page 1 gives back the plan" : step === PAD.line ? "The plan XOR page 1 gives the ciphertext" : "The plan's bits over page 1 of the notebook"}
            />
            <div className="mt-4 lg:mt-10 min-h-[2.5rem] flex justify-center">
                <AnimatePresence mode="wait">
                    {step >= PAD.line && (
                        <motion.div key={step} {...enter} className="text-center text-sm lg:text-base">
                            {decrypt ? (
                                <span className="inline-flex flex-wrap items-baseline justify-center gap-x-3"><TeX>{String.raw`(m \oplus k) \oplus k = m`}</TeX><span className="text-[#70747d]">→ {decode(PLAN_BYTES)}</span></span>
                            ) : (
                                <span className="inline-flex flex-wrap items-baseline justify-center gap-x-3"><TeX>{String.raw`c = m \oplus k`}</TeX><span className="text-[#70747d]">{pageBits(PLAN_BYTES.length)} bits of plan, {pageBits(PAGE_1.length)} bits of page</span></span>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

const BITS = [0, 1, 2, 3, 4, 5, 6, 7];

// XOR on one byte: V's bits, the page's bits, the result. Columns where the page has a 1 are shaded:
// those are the bits that flip.
const ByteXor = () => {
    const m = PLAN_BYTES[0], k = PAGE_1[0], c = m ^ k;
    const rows: { label: string; op: string; byte: number; tone: "plain" | "secret" | "cipher" }[] = [
        { label: "V", op: "", byte: m, tone: "plain" },
        { label: "page", op: "⊕", byte: k, tone: "secret" },
        { label: "c", op: "=", byte: c, tone: "cipher" },
    ];

    return (
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5 lg:gap-x-16">
            <div className="relative">
                {/* Shade the columns that flip */}
                <div aria-hidden className="absolute inset-y-0 left-[4.5rem] lg:left-[6.5rem] flex gap-1 lg:gap-1.5 -my-2">
                    {BITS.map((b) => (
                        <motion.span
                            key={b}
                            className={`w-6 lg:w-10 ${b === 4 ? "ml-1.5 lg:ml-3" : ""}`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: bitAt(k, b) ? 1 : 0 }}
                            transition={{ duration: duration.base, ease, delay: 0.4 + b * 0.05 }}
                            style={{ background: color.wash }}
                        />
                    ))}
                </div>
                <div className="relative space-y-2 lg:space-y-3">
                    {rows.map((r, i) => (
                        <motion.div key={r.label} className="flex items-center" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.base, ease, delay: i * 0.25 }}>
                            <span className="w-6 lg:w-8 text-center text-lg lg:text-2xl text-[#70747d]">{r.op}</span>
                            <span className={`w-12 lg:w-[4.5rem] text-[11px] lg:text-xs uppercase tracking-[0.15em] text-[#70747d]`}>{r.label}</span>
                            <span className="flex gap-1 lg:gap-1.5">
                                {BITS.map((b) => (
                                    <span
                                        key={b}
                                        className={`w-6 h-8 lg:w-10 lg:h-12 flex items-center justify-center font-mono text-lg lg:text-3xl tabular-nums ${b === 4 ? "ml-1.5 lg:ml-3" : ""}`}
                                        style={{
                                            background: r.tone === "secret" ? color.ink : undefined,
                                            backgroundImage: r.tone === "cipher" ? hatchLight : undefined,
                                            outline: r.tone === "cipher" ? `1px solid ${color.faint}` : undefined,
                                            outlineOffset: -1,
                                            color: r.tone === "secret" ? color.paper : color.ink,
                                        }}
                                    >
                                        {bitAt(r.byte, b)}
                                    </span>
                                ))}
                            </span>
                            <span className="ml-3 lg:ml-4 font-mono text-sm lg:text-lg text-[#70747d] tabular-nums">{hex(r.byte)}</span>
                        </motion.div>
                    ))}
                </div>
            </div>

            <motion.table className="font-mono text-sm lg:text-base tabular-nums" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: duration.base, ease, delay: 0.9 }} aria-label="XOR truth table">
                <thead>
                    <tr className="text-[11px] lg:text-xs tracking-[0.1em] text-[#70747d]">
                        <th className="px-2 lg:px-3 pb-1 font-normal">a</th>
                        <th className="px-2 lg:px-3 pb-1 font-normal">b</th>
                        <th className="px-2 lg:px-3 pb-1 font-normal">a ⊕ b</th>
                    </tr>
                </thead>
                <tbody>
                    {[[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => (
                        <tr key={`${a}${b}`} className="text-center">
                            <td className="px-2 lg:px-3 py-0.5">{a}</td>
                            <td className="px-2 lg:px-3 py-0.5">{b}</td>
                            <td className="px-2 lg:px-3 py-0.5">{a ^ b}</td>
                        </tr>
                    ))}
                </tbody>
            </motion.table>

            <div className="basis-full text-center text-sm text-[#70747d]">Page bit 1: flip. Page bit 0: keep.</div>
        </div>
    );
};

const HexRow = ({ bytes, tone, delay = 0 }: { bytes: Uint8Array; tone: "secret" | "cipher"; delay?: number }) => (
    <div className="flex justify-center gap-[2px] lg:gap-1">
        {Array.from(bytes, (b, i) => (
            <motion.span
                key={i}
                className="w-[18px] lg:w-7 py-0.5 text-center font-mono text-[10px] lg:text-sm tabular-nums"
                style={tone === "secret" ? { background: color.ink, color: color.paper } : { backgroundImage: hatchLight, outline: `1px solid ${color.faint}`, outlineOffset: -1 }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: duration.fast, ease, delay: delay + i * 0.02 }}
            >
                {hex(b)}
            </motion.span>
        ))}
    </div>
);

const derivation: { tex: string; why: string }[] = [
    { tex: String.raw`c = m \oplus k`, why: "how c was made" },
    { tex: String.raw`k = m \oplus c`, why: "one page for every guess m" },
    { tex: String.raw`\Pr[\,C = c \mid M = m\,] = \Pr[\,K = m \oplus c\,] = 2^{-${pageBits(PLAN_LINE.length)}}`, why: "every page equally likely" },
    { tex: String.raw`\Pr[\,M = m \mid C = c\,] = \Pr[\,M = m\,]`, why: "c changes nothing" },
];

// Varga's ciphertext, and two pages that each explain it: the real page 1 and a decoy page k′ = m′ ⊕ c.
// Below, the proof of perfect secrecy builds up one line per step.
const Decoy = ({ step }: { step: number }) => {
    const data = useMemo(() => {
        const c = otpCipher();
        return { c, decoyPage: pageFor(DECOY_LINE, c) };
    }, []);
    const lines = step - PAD.decoy + 1; // decoy shows 1 line, then one more per step

    return (
        <div className="relative space-y-3 lg:space-y-6">
            <div className="space-y-1.5">
                <div className={`${labelClass} text-center flex items-center justify-center gap-2`}><RoleGlyph role="varga" size={10} /> Intercepted · c</div>
                <HexRow bytes={data.c} tone="cipher" />
            </div>
            <div className="grid gap-3 lg:gap-5">
                <PageOption label="⊕ page 1 · in the notebook" page={PAGE_1} result={decode(PLAN_BYTES)} />
                <PageOption label="⊕ page k′ · a decoy" page={data.decoyPage} result={DECOY_LINE} delay={0.3} />
            </div>

            <ol className="mx-auto max-w-2xl pt-1 lg:pt-3 space-y-0.5 lg:space-y-1 text-[13px] lg:text-base">
                {derivation.slice(0, Math.max(1, lines)).map((d, i) => {
                    const current = i === lines - 1;
                    return (
                        <motion.li key={i} {...enter} className="relative grid grid-cols-[1fr] lg:grid-cols-[1fr_11rem] items-center gap-6 pl-4">
                            <motion.span aria-hidden className="absolute left-0 top-1 bottom-1 w-[2px] bg-[#171717]" animate={{ opacity: current ? 1 : 0 }} />
                            <span className="overflow-x-auto whitespace-nowrap"><TeX>{d.tex}</TeX></span>
                            <span className={`hidden lg:block text-sm ${current ? "text-[#171717]" : "text-[#70747d]"}`}>{d.why}</span>
                        </motion.li>
                    );
                })}
            </ol>

            <div className="hidden lg:block absolute -right-4 -top-6">
                <Stamp show={step === PAD.perfect} size="md" tilt={-5}>Perfect secrecy</Stamp>
            </div>
        </div>
    );
};

const PageOption = ({ label, page, result, delay = 0 }: { label: string; page: Uint8Array; result: string; delay?: number }) => (
    <div className="space-y-1">
        <div className="text-[10px] lg:text-xs uppercase tracking-[0.15em] text-[#70747d] text-center">{label}</div>
        <HexRow bytes={page} tone="secret" delay={delay} />
        <motion.div
            className="text-center text-lg lg:text-3xl tracking-tight"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.base, ease, delay: delay + 0.5 }}
        >
            = {result}
        </motion.div>
    </div>
);

// The notebook burns: each message uses up its pages, until one doesn't fit
const Notebook = () => {
    const reduced = useReducedMotion();
    const usage = useMemo(() => bookUsage(BOOK_MESSAGES), []);
    const [shown, setShown] = useState(reduced ? usage.length : 0);

    useEffect(() => {
        if (reduced) { setShown(usage.length); return; }
        setShown(0);
        const ids = usage.map((_, i) => setTimeout(() => setShown(i + 1), 500 + i * 1100));
        return () => ids.forEach(clearTimeout);
    }, [reduced, usage]);

    const owner = (p: number) => usage.findIndex((u) => p >= u.first && p < u.first + u.got);
    const last = usage[usage.length - 1];

    return (
        <div className="flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-14">
            <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] lg:grid-cols-8 gap-[3px] lg:gap-1.5" aria-label={`A notebook of ${BOOK_PAGES} pages`}>
                {Array.from({ length: BOOK_PAGES }, (_, p) => {
                    const o = owner(p);
                    const burned = o >= 0 && o < shown;
                    return (
                        <motion.span
                            key={p}
                            className="w-3.5 h-[18px] lg:w-6 lg:h-8 border-[1.5px]"
                            animate={{
                                backgroundColor: burned ? "rgba(255,255,255,0)" : color.ink,
                                borderColor: burned ? color.faint : color.ink,
                            }}
                            transition={{ duration: duration.fast, ease, delay: burned ? (p - usage[o].first) * 0.02 : 0 }}
                        />
                    );
                })}
            </div>
            <ul className="space-y-1 lg:space-y-3 text-sm lg:text-base min-w-[16rem]">
                {usage.map((u, i) => (
                    <motion.li key={u.label} className="flex items-baseline justify-between gap-4" animate={{ opacity: i < shown ? 1 : 0.15 }} transition={{ duration: duration.fast, ease }}>
                        <span>{u.label}</span>
                        <span className="font-mono tabular-nums text-[#70747d] text-xs lg:text-sm">
                            {u.bytes.toLocaleString("en-GB")} B · {u.pages.toLocaleString("en-GB")} {u.pages === 1 ? "page" : "pages"}
                        </span>
                    </motion.li>
                ))}
                <motion.li className="pt-1 lg:pt-2 text-sm" style={{ color: color.red }} animate={{ opacity: shown >= usage.length ? 1 : 0 }} transition={{ duration: duration.base, ease }}>
                    Out of pages · {last.short.toLocaleString("en-GB")} short
                </motion.li>
            </ul>
        </div>
    );
};

// The two-time pad: the floor plan and the escape route encrypted with the same page. Each is noise on
// its own. Overlaid (XOR), the page cancels and Varga sees both drawings at once.
const TwoTime = ({ overlay }: { overlay: boolean }) => {
    const reduced = useReducedMotion();
    const d = useMemo(() => {
        const page = blueprintPage();
        const m1 = floorPlan(), m2 = escapeRoute();
        const c1 = xorBitmap(m1, page), c2 = xorBitmap(m2, page);
        return { m1, m2, c1, c2, both: xorBitmaps(c1, c2) };
    }, []);
    const slide = reduced ? 0 : duration.base;

    return (
        <div className="space-y-3 lg:space-y-6">
            <AnimatePresence initial={false}>
                {!overlay && (
                    <motion.div key="plain" className="grid grid-cols-2 gap-4 lg:gap-8 max-w-[14rem] lg:max-w-sm mx-auto" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: duration.base, ease }}>
                        <Thumb label="m₁ · floor plan"><BitmapView bitmap={d.m1} label="The museum floor plan" /></Thumb>
                        <Thumb label="m₂ · escape route"><BitmapView bitmap={d.m2} label="The escape route: north to the ring road" /></Thumb>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="relative mx-auto max-w-2xl">
                <div className="grid grid-cols-2 gap-3 lg:gap-6">
                    {[d.c1, d.c2].map((c, i) => (
                        <motion.div
                            key={i}
                            className="space-y-1.5"
                            animate={overlay ? { x: i === 0 ? "52%" : "-52%", opacity: 0 } : { x: 0, opacity: 1 }}
                            transition={{ x: { duration: slide, ease }, opacity: { duration: duration.fast, delay: overlay ? slide : 0 } }}
                        >
                            <div className="border border-[#c4c7cc]">
                                <BitmapView bitmap={c} tone="cipher" label={`Ciphertext ${i + 1}: noise`} />
                            </div>
                            <div className="text-center text-[10px] lg:text-xs uppercase tracking-[0.15em] text-[#70747d]">
                                c{i ? "₂" : "₁"} = m{i ? "₂" : "₁"} ⊕ page 1
                            </div>
                        </motion.div>
                    ))}
                </div>

                <AnimatePresence>
                    {overlay && (
                        <motion.div
                            key="both"
                            className="absolute inset-x-0 top-0 mx-auto w-1/2 space-y-1.5"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: duration.base, ease, delay: overlay ? slide * 0.9 : 0 }}
                        >
                            <div className="border" style={{ borderColor: color.red }}>
                                <BitmapView bitmap={d.both} tone="red" label="Both drawings, recovered from c1 XOR c2" />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="min-h-[2.5rem] flex justify-center text-sm lg:text-base">
                <AnimatePresence mode="wait">
                    {overlay ? (
                        <motion.div key="algebra" {...enter} className="text-center space-y-1" style={{ color: color.red }}>
                            <TeX>{String.raw`c_1 \oplus c_2 = (m_1 \oplus k) \oplus (m_2 \oplus k) = m_1 \oplus m_2`}</TeX>
                        </motion.div>
                    ) : (
                        <motion.div key="same" {...enter} className="text-center text-sm text-[#70747d]">
                            The same {blueprintBytes.toLocaleString("en-GB")} bytes of page, used twice
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

const Thumb = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="space-y-1">
        <div className="border border-[#c4c7cc]">{children}</div>
        <div className="text-center text-[9px] lg:text-[11px] uppercase tracking-[0.15em] text-[#70747d]">{label}</div>
    </div>
);

// Hand-off to chapter 04: the floor plan in the clear, and the 32-byte key from chapter 02
export const FloorPlanAndKey = () => {
    const plan = useMemo(() => floorPlan(), []);
    return (
        <div className="flex flex-col items-center gap-4 lg:gap-8">
            <div className="w-full max-w-[17rem] lg:max-w-md border border-[#c4c7cc]">
                <BitmapView bitmap={plan} label="The museum floor plan" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
                <span className="font-mono tabular-nums text-[#70747d]">{blueprintBytes.toLocaleString("en-GB")} bytes of plan</span>
                <span className="text-[#70747d]">·</span>
                <KeyChip kind="shared" role="architect" with="insider" label="Key · 32 bytes" hex={Array.from(LINE_KEY, hex).join("")} />
            </div>
        </div>
    );
};

// V, its page byte and its ciphertext byte, for the text
const spaced = (b: number) => `${bin(b).slice(0, 4)} ${bin(b).slice(4)}`;
export const vByte = () => ({ m: spaced(PLAN_BYTES[0]), k: spaced(PAGE_1[0]), c: spaced(PLAN_BYTES[0] ^ PAGE_1[0]), cHex: hex(PLAN_BYTES[0] ^ PAGE_1[0]), mChar: printable(PLAN_BYTES[0]) });
