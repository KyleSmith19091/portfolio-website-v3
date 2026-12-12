import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import TeX from "../../math";
import { RoleGlyph } from "../glyph";
import { Cells, printable } from "../cells";
import { Control } from "../figure";
import { PixelView } from "../figures/pixels";
import { BitmapView } from "../figures/bitmap";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { FloorPlanAndKey } from "./03-visual";
import { SBOX, avalanche, encryptBlock, gfInverse, mixTerms, roundStates, traceBlock, xtime } from "@/lib/crypto-math/aes";
import {
    DRIVER_LINE, KEY, PLAN_BLOCK, ROUND_KEYS, blockMask, distinctBlocks, driverCipher, driverKeystream, floorPlanImage, planTrace,
} from "@/lib/crypto-math/aes-demo";
import { flipBit } from "@/lib/crypto-math/otp";
import { PLAN_LINE, encode, hex } from "@/lib/crypto-math/plan-line";

// Step indices of chapter 04's stage (kept in one place so text and visual stay in sync)
export const AES = {
    key: 0,
    block: 1,
    addKey: 2,
    sub: 3,
    shift: 4,
    mix: 5,
    roundKey: 6,
    rounds: 7,
    avalanche: 8,
    repeat: 9,
    ecb: 10,
    varga: 11,
    ctr: 12,
    compare: 13,
    handoff: 14,
} as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };
const x = (b: number) => String.raw`\mathtt{${hex(b)}}`;

// Trace of the plan's first block: 0 input, 1 after the first AddRoundKey, then round 1's moves
const T = { input: 0, key0: 1, sub: 2, shift: 3, mix: 4, key1: 5 } as const;

// One pinned visual for the whole chapter. It opens on chapter 03's last frame (the floor plan and one
// short key), takes 16 bytes of the plan through AES move by move and round by round, flips one bit
// for the avalanche, then encrypts the floor plan in ECB (the outline leaks) and in CTR (it doesn't).
// It ends on the Driver's line sealed in CTR (→ chapter 05).
export const AesVisual = ({ step }: { step: number }) => {
    const trace = useMemo(() => planTrace(), []);
    const group =
        step === AES.key ? "key"
        : step === AES.block ? "block"
        : step <= AES.roundKey ? "move"
        : step === AES.rounds ? "rounds"
        : step === AES.avalanche ? "avalanche"
        : step <= AES.compare ? `image-${step}`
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
                    {group === "key" && <FloorPlanAndKey />}
                    {group === "block" && <Block />}
                    {group === "move" && <Move step={step} trace={trace} />}
                    {group === "rounds" && <Rounds />}
                    {group === "avalanche" && <Avalanche />}
                    {group.startsWith("image") && <Images step={step} />}
                    {group === "handoff" && <Handoff />}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

const title = (step: number) => {
    switch (step) {
        case AES.key: return "The floor plan · and one short key";
        case AES.block: return "One block · 16 bytes · the state";
        case AES.addKey: return "AddRoundKey · state ⊕ round key 0";
        case AES.sub: return "SubBytes · every byte through the S-box";
        case AES.shift: return "ShiftRows · row r moves r places left";
        case AES.mix: return "MixColumns · each column blended";
        case AES.roundKey: return "AddRoundKey · round key 1";
        case AES.rounds: return "AES-256 · 14 rounds";
        case AES.avalanche: return "One bit in · about half out";
        case AES.repeat: return "The floor plan as an image · 16-byte blocks";
        case AES.ecb: return "ECB · each block encrypted on its own";
        case AES.varga: return "An intercepted attachment, drawn as pixels";
        case AES.ctr: return "CTR · AES grows a page from a counter";
        case AES.compare: return "The same floor plan · ECB and CTR";
        case AES.handoff: return "The Driver's line · sealed in CTR";
        default: return "";
    }
};

// ---- The state grid ----

type Tone = "plain" | "secret" | "cipher";

type GridProps = {
    bytes: Uint8Array;
    tone: Tone;
    // Where byte i sits; default is FIPS-197 column-major (row i % 4, column ⌊i / 4⌋)
    place?: (i: number) => [number, number];
    // Bytes drawn at full strength (others fade); undefined = all
    lit?: (i: number) => boolean;
    // Bytes with a heavy outline
    ring?: (i: number) => boolean;
    onFocus?: (i: number) => void;
    chars?: boolean;
    label: string;
};

const home = (i: number): [number, number] => [i % 4, Math.floor(i / 4)];

// 16 cells, absolutely positioned so ShiftRows can slide them. Values cross-fade when they change.
const Grid = ({ bytes, tone, place = home, lit, ring, onFocus, chars, label }: GridProps) => (
    <div className="relative w-[104px] h-[104px] lg:w-[176px] lg:h-[176px] xl:w-[208px] xl:h-[208px] shrink-0" role="img" aria-label={label}>
        {Array.from(bytes, (b, i) => {
            const [r, c] = place(i);
            const on = lit ? lit(i) : true;
            const style =
                tone === "secret" ? { background: color.ink, color: color.paper }
                : tone === "cipher" ? { backgroundImage: hatchLight, outline: `1px solid ${color.faint}`, outlineOffset: -1 }
                : { outline: `1px solid ${color.faint}`, outlineOffset: -1 };
            return (
                <motion.div
                    key={i}
                    className="absolute w-1/4 h-1/4 p-[1.5px] lg:p-[3px]"
                    initial={false}
                    animate={{ left: `${c * 25}%`, top: `${r * 25}%`, opacity: on ? 1 : 0.2 }}
                    transition={{ duration: duration.base, ease }}
                    onMouseEnter={onFocus && (() => onFocus(i))}
                    onClick={onFocus && (() => onFocus(i))}
                >
                    <div
                        className="relative w-full h-full flex flex-col items-center justify-center font-mono tabular-nums text-[11px] lg:text-lg xl:text-xl leading-none"
                        style={{ ...style, boxShadow: ring?.(i) ? `0 0 0 2px ${color.ink}` : undefined, transition: "box-shadow 0.3s" }}
                    >
                        <motion.span key={b} className="whitespace-nowrap" initial={{ opacity: 0.2, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.fast, ease, delay: i * 0.01 }}>
                            {hex(b)}
                        </motion.span>
                        {chars && <span className="hidden lg:block mt-1 text-[10px] text-[#70747d] font-sans">{printable(b)}</span>}
                    </div>
                </motion.div>
            );
        })}
    </div>
);

const Op = ({ children }: { children: ReactNode }) => <span className="text-base lg:text-3xl text-[#70747d] px-0.5 lg:px-1">{children}</span>;

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex flex-col items-center gap-1.5 lg:gap-3">
        {children}
        <span className="text-[9px] lg:text-[11px] uppercase tracking-[0.15em] text-[#70747d] text-center">{label}</span>
    </div>
);

// ---- Step 1: the first 16 bytes of the plan line, written column by column into the state ----

const Block = () => {
    const chars = Array.from(PLAN_LINE);
    return (
        <div className="flex flex-col items-center gap-4 lg:gap-8">
            <div className="text-2xl lg:text-5xl tracking-tight">
                {chars.slice(0, 16).join("")}
                <span className="text-[#c4c7cc]">{chars.slice(16).join("")}</span>
            </div>
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.base, ease, delay: 0.3 }}>
                <Grid bytes={PLAN_BLOCK} tone="plain" chars label="The first 16 bytes of the plan line, column by column in a 4 by 4 grid" />
            </motion.div>
            <div className="text-sm text-[#70747d] text-center">byte 1 top left, then down each column · the last “0” waits for block 2</div>
        </div>
    );
};

// ---- Steps 2–6: the four moves, one at a time, on round 1 ----

const Move = ({ step, trace }: { step: number; trace: ReturnType<typeof planTrace> }) => {
    const [focus, setFocus] = useState(0);
    const s = (k: number) => trace[k].state;

    if (step === AES.shift) return <Shift before={s(T.sub)} />;

    const [before, after, key, working] =
        step === AES.addKey ? [s(T.input), s(T.key0), ROUND_KEYS[0], addWorking(s(T.input)[focus], ROUND_KEYS[0][focus], s(T.key0)[focus])]
        : step === AES.sub ? [s(T.key0), s(T.sub), undefined, subWorking(s(T.key0)[focus])]
        : step === AES.mix ? [s(T.shift), s(T.mix), undefined, mixWorking(s(T.shift), focus)]
        : [s(T.mix), s(T.key1), ROUND_KEYS[1], addWorking(s(T.mix)[focus], ROUND_KEYS[1][focus], s(T.key1)[focus])];

    const mix = step === AES.mix;
    const col = Math.floor(focus / 4);
    const beforeTone: Tone = step === AES.addKey ? "plain" : "cipher";

    return (
        <div className="flex flex-col items-center gap-2 lg:gap-8">
            <div className="flex items-center gap-1 lg:gap-3">
                <Labelled label={step === AES.addKey ? "state · the plan" : "state"}>
                    <Grid bytes={before} tone={beforeTone} chars={step === AES.addKey} onFocus={mix ? undefined : setFocus}
                        lit={mix ? (i) => Math.floor(i / 4) === col : undefined} ring={(i) => !mix && i === focus} label="State before" />
                </Labelled>
                {key ? (
                    <>
                        <Op>⊕</Op>
                        <Labelled label={`round key ${step === AES.addKey ? 0 : 1}`}>
                            <Grid bytes={key} tone="secret" ring={(i) => i === focus} label="Round key" onFocus={setFocus} />
                        </Labelled>
                        <Op>=</Op>
                    </>
                ) : (
                    <Op>{step === AES.sub ? "S →" : "→"}</Op>
                )}
                <Labelled label={step === AES.roundKey ? "end of round 1" : "state"}>
                    <Grid bytes={after} tone="cipher" onFocus={setFocus} ring={(i) => i === focus} lit={mix ? (i) => Math.floor(i / 4) === col : undefined} label="State after" />
                </Labelled>
                {step === AES.sub && <SboxMap focus={before[focus]} />}
            </div>
            <div className="min-h-[3.5rem] lg:min-h-[4.5rem] text-center text-[13px] lg:text-lg">
                {working}
                {step === AES.roundKey && <RoundKeyStrip />}
            </div>
        </div>
    );
};

const addWorking = (a: number, k: number, out: number) => <TeX>{String.raw`${x(a)} \oplus ${x(k)} = ${x(out)}`}</TeX>;

const subWorking = (b: number) => (
    <div className="space-y-1">
        <TeX>{String.raw`S(${x(b)}) = ${x(SBOX[b])}`}</TeX>
        <div className="text-[12px] lg:text-sm text-[#70747d]">
            <TeX>{String.raw`${x(b)}^{-1} = ${x(gfInverse(b))} \;\text{in GF}(2^8),\; \text{then bits shuffled} \oplus \mathtt{63}`}</TeX>
        </div>
    </div>
);

const mixWorking = (s: Uint8Array, i: number) => {
    const r = i % 4, c = Math.floor(i / 4);
    const t = mixTerms(s, r, c);
    const out = t.reduce((a, v) => a ^ v.product, 0);
    const two = t.find((v) => v.coef === 2)!;
    const coef = (k: number) => (k === 1 ? "" : `${k} \\cdot `);
    return (
        <div className="space-y-1 overflow-x-auto max-w-[92vw]">
            <div className="whitespace-nowrap">
                <TeX>{String.raw`${t.map((v) => `${coef(v.coef)}${x(v.input)}`).join(" \\oplus ")} = ${t.map((v) => x(v.product)).join(" \\oplus ")} = ${x(out)}`}</TeX>
            </div>
            <div className="text-[12px] lg:text-sm text-[#70747d] whitespace-nowrap">
                <TeX>{String.raw`2 \cdot ${x(two.input)} = ${x(two.input)} \ll 1 ${two.input & 0x80 ? String.raw`\oplus \mathtt{1b}` : ""} = ${x(xtime(two.input))}`}</TeX>
                <span className="ml-3">· hover a byte on the right</span>
            </div>
        </div>
    );
};

// The S-box as a 16 × 16 map: row = high hex digit, column = low. The looked-up entry is inked.
const SboxMap = ({ focus }: { focus: number }) => (
    <div className="hidden lg:flex flex-col items-center gap-3 ml-6">
        <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-px" aria-label={`The S-box: entry ${hex(focus)} is ${hex(SBOX[focus])}`}>
            {Array.from(SBOX, (_, b) => {
                const hit = b === focus;
                const line = b >> 4 === focus >> 4 || (b & 15) === (focus & 15);
                return <span key={b} className="w-2 h-2" style={{ background: hit ? color.ink : line ? color.faint : color.wash, transition: "background 0.3s" }} />;
            })}
        </div>
        <span className="text-[11px] uppercase tracking-[0.15em] text-[#70747d]">S-box · row {hex(focus)[0]} · column {hex(focus)[1]}</span>
    </div>
);

// ShiftRows on one grid: the cells slide, after a beat
const Shift = ({ before }: { before: Uint8Array }) => {
    const reduced = useReducedMotion();
    const [moved, setMoved] = useState(!!reduced);
    useEffect(() => {
        if (reduced) return;
        const id = setTimeout(() => setMoved(true), 700);
        return () => clearTimeout(id);
    }, [reduced]);
    const place = (i: number): [number, number] => {
        const [r, c] = home(i);
        return moved ? [r, (c - r + 4) % 4] : [r, c];
    };
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-8">
            <div className="flex items-center gap-2 lg:gap-6">
                <Grid bytes={before} tone="cipher" place={place} label="ShiftRows: row r moves r places to the left" />
                <div className="h-[104px] lg:h-[176px] xl:h-[208px] flex flex-col font-mono text-[11px] lg:text-sm text-[#70747d]">
                    {[0, 1, 2, 3].map((r) => <span key={r} className="h-1/4 flex items-center">← {r}</span>)}
                </div>
            </div>
            <div className="min-h-[3.5rem] lg:min-h-[4.5rem] text-center text-sm lg:text-base text-[#70747d]">Each column now holds one byte from every old column</div>
        </div>
    );
};

const RoundKeyStrip = () => (
    <div className="mt-2 lg:mt-4 flex flex-col items-center gap-1.5">
        <div className="flex gap-[3px] lg:gap-1">
            {ROUND_KEYS.map((k, r) => (
                <span key={r} className="w-3 h-4 lg:w-5 lg:h-6" style={{ background: r <= 1 ? color.ink : "transparent", border: `1.5px solid ${color.ink}` }} title={`Round key ${r}: ${Array.from(k, hex).join("")}`} />
            ))}
        </div>
        <span className="text-[11px] lg:text-xs text-[#70747d]">32-byte key → {ROUND_KEYS.length} round keys · {ROUND_KEYS.length * 16} bytes</span>
    </div>
);

// ---- Steps 7–8: all the rounds, then the avalanche ----

// Plays 0 → n once on entering (unless motion is reduced); any click takes over
const usePlay = (n: number, key: unknown = null) => {
    const reduced = useReducedMotion();
    const [r, setR] = useState(reduced ? n : 0);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
    useEffect(() => {
        stop();
        if (reduced) { setR(n); return; }
        setR(0);
        timers.current = Array.from({ length: n }, (_, i) => setTimeout(() => setR(i + 1), 500 + i * 200));
        return stop;
    }, [n, reduced, key]);
    const pick = useCallback((v: number) => { stop(); setR(v); }, []);
    return [r, pick] as const;
};

const Ticks = ({ n, value, onPick, bars }: { n: number; value: number; onPick: (r: number) => void; bars?: number[] }) => (
    <div className="flex items-end justify-center gap-[3px] lg:gap-1.5">
        {Array.from({ length: n + 1 }, (_, r) => (
            <button
                key={r}
                type="button"
                onClick={() => onPick(r)}
                onMouseEnter={() => onPick(r)}
                className="cursor-none flex flex-col items-center gap-1"
                aria-label={`Round ${r}`}
            >
                {bars && (
                    <span className="relative w-3.5 lg:w-6 h-8 lg:h-20 flex items-end">
                        <motion.span
                            className="w-full"
                            animate={{ height: `${(bars[r] / 128) * 100}%`, backgroundColor: r === value ? color.ink : color.faint }}
                            transition={{ duration: duration.fast, ease }}
                        />
                    </span>
                )}
                <span className={`${bars ? "hidden lg:block" : ""} w-3.5 lg:w-6 text-center font-mono text-[9px] lg:text-[11px] tabular-nums ${r === value ? "text-[#171717]" : "text-[#c4c7cc]"}`}>{r}</span>
            </button>
        ))}
    </div>
);

const Rounds = () => {
    const states = useMemo(() => roundStates(planTrace()), []);
    const n = states.length - 1;
    const [r, pick] = usePlay(n);
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-8">
            <div className="flex items-center gap-2 lg:gap-6">
                <Labelled label="in">
                    <Grid bytes={PLAN_BLOCK} tone="plain" chars label="The plan's first block" />
                </Labelled>
                <Op>→</Op>
                <Labelled label={r === n ? "ciphertext" : `after round ${r}`}>
                    <Grid bytes={states[r]} tone="cipher" label={`The state after round ${r}`} />
                </Labelled>
            </div>
            <div className="space-y-2">
                <Ticks n={n} value={r} onPick={pick} />
                <div className="text-center text-[11px] lg:text-xs text-[#70747d]">round · tap or hover to scrub</div>
            </div>
        </div>
    );
};

const Avalanche = () => {
    const [flip, setFlip] = useState(7); // bit index 0…127 of the block; 7 = last bit of V
    const data = useMemo(() => {
        const twin = flipBit(PLAN_BLOCK, flip >> 3, flip & 7);
        return {
            twin,
            a: roundStates(planTrace()),
            b: roundStates(traceBlock(KEY, twin, ROUND_KEYS)),
            diff: avalanche(KEY, PLAN_BLOCK, twin),
        };
    }, [flip]);
    const n = data.diff.length - 1;
    const [r, pick] = usePlay(n, flip);
    const differs = (i: number) => data.a[r][i] !== data.b[r][i];
    const text = (b: Uint8Array) => Array.from(b, (c) => (c === 0x20 ? " " : printable(c))).join("");

    return (
        <div className="flex flex-col items-center gap-2 lg:gap-6">
            <div className="flex items-center gap-3 lg:gap-8">
                <Labelled label={text(PLAN_BLOCK)}>
                    <Grid bytes={data.a[r]} tone="cipher" label={`${PLAN_LINE.slice(0, 16)} after round ${r}`} />
                </Labelled>
                <Labelled label={text(data.twin)}>
                    <Grid bytes={data.b[r]} tone="cipher" ring={differs} label={`The one-bit twin after round ${r}; differing bytes outlined`} />
                </Labelled>
            </div>
            <div className="flex flex-col items-center gap-1">
                <Ticks n={n} value={r} onPick={pick} bars={data.diff} />
                <div className="text-center text-[11px] lg:text-sm text-[#70747d]">
                    after round {r}: <span className="text-[#171717] font-mono tabular-nums">{data.diff[r]}</span> of 128 bits differ
                    <button type="button" className="lg:hidden ml-3 text-[10px] uppercase tracking-[0.15em] text-[#171717] underline underline-offset-4" onClick={() => setFlip((f) => (f * 37 + 53) % 128)}>Flip another</button>
                </div>
            </div>
            <div className="hidden lg:block"><Control onClick={() => setFlip((f) => (f * 37 + 53) % 128)}>Flip a different bit</Control></div>
        </div>
    );
};

// ---- Steps 9–13: the floor plan, in ECB and in CTR ----

const Frame = ({ label, tone = "ink", children }: { label: ReactNode; tone?: "ink" | "red"; children: ReactNode }) => (
    <div className="space-y-1 lg:space-y-2">
        <div className="border" style={{ borderColor: tone === "red" ? color.red : color.faint }}>{children}</div>
        <div className="text-center text-[9px] lg:text-[11px] uppercase tracking-[0.15em]" style={{ color: tone === "red" ? color.red : color.muted }}>{label}</div>
    </div>
);

// On mobile only the first 8 bytes fit; the rest are elided
const HexStrip = ({ bytes, tone }: { bytes: Uint8Array; tone: Tone }) => (
    <span className="inline-flex gap-px">
        {Array.from(bytes, (b, i) => (
            <span
                key={i}
                className={`w-[18px] lg:w-6 text-center font-mono text-[9px] lg:text-xs tabular-nums py-0.5 ${i >= 8 ? "hidden lg:inline-block" : ""}`}
                style={tone === "secret" ? { background: color.ink, color: color.paper } : tone === "cipher" ? { backgroundImage: hatchLight, outline: `1px solid ${color.faint}`, outlineOffset: -1 } : {}}
            >
                {hex(b)}
            </span>
        ))}
        {bytes.length > 8 && <span className="lg:hidden w-4 text-center text-[9px] text-[#70747d]">…</span>}
    </span>
);

const Images = ({ step }: { step: number }) => {
    const img = useMemo(() => floorPlanImage(), []);
    const { width: w, height: h } = img;
    const mask = useMemo(() => blockMask(img.ecb, img.width, img.height), [img]);
    const view = (bytes: Uint8Array, tone: "ink" | "cipher" | "red", label: string) => <PixelView bytes={bytes} width={w} height={h} tone={tone} label={label} />;

    if (step === AES.repeat) {
        const white = img.pixels.slice(0, 16);
        return (
            <div className="flex flex-col items-center gap-3 lg:gap-6">
                <div className="w-full max-w-[11rem] lg:max-w-md">
                    <Frame label={`${w} × ${h} pixels · 4 bytes each · ${img.pixels.length.toLocaleString("en-GB")} bytes`}>{view(img.pixels, "ink", "The museum floor plan")}</Frame>
                </div>
                <div className="text-sm lg:text-base text-center">
                    {img.blocks.toLocaleString("en-GB")} blocks · only <span className="font-mono">{distinctBlocks(img.pixels)}</span> different
                </div>
                <div className="flex flex-col items-center gap-1 lg:gap-2 text-[11px] lg:text-sm">
                    <span className="text-[#70747d]">four white pixels</span>
                    <HexStrip bytes={white} tone="plain" />
                    <span className="text-[#70747d]">AES · same key ↓ every time</span>
                    <HexStrip bytes={encryptBlock(KEY, white, ROUND_KEYS)} tone="cipher" />
                </div>
            </div>
        );
    }

    if (step === AES.ecb || step === AES.compare) {
        const ecb = step === AES.ecb;
        return (
            <div className="space-y-3 lg:space-y-6">
                <div className="grid grid-cols-2 gap-3 lg:gap-8 max-w-[22rem] lg:max-w-2xl mx-auto">
                    {ecb ? (
                        <Frame label="plan">{view(img.pixels, "ink", "The museum floor plan")}</Frame>
                    ) : (
                        <Frame label="ECB" tone="red">{view(img.ecb, "cipher", "The floor plan encrypted in ECB mode: the outline shows")}</Frame>
                    )}
                    {ecb ? (
                        <Frame label="ECB · encrypted">{view(img.ecb, "cipher", "The floor plan encrypted in ECB mode")}</Frame>
                    ) : (
                        <Frame label="CTR">{view(img.ctr, "cipher", "The floor plan encrypted in CTR mode: noise")}</Frame>
                    )}
                </div>
                <div className="text-center text-sm lg:text-base text-[#70747d]">
                    {ecb ? (
                        <>distinct blocks in: <span className="font-mono text-[#171717]">{distinctBlocks(img.pixels)}</span> · out: <span className="font-mono text-[#171717]">{distinctBlocks(img.ecb)}</span></>
                    ) : (
                        <>distinct blocks · ECB <span className="font-mono text-[#171717]">{distinctBlocks(img.ecb)}</span> · CTR <span className="font-mono text-[#171717]">{distinctBlocks(img.ctr).toLocaleString("en-GB")}</span> of {img.blocks.toLocaleString("en-GB")}</>
                    )}
                </div>
            </div>
        );
    }

    if (step === AES.varga) {
        return (
            <div className="flex flex-col items-center gap-3 lg:gap-6">
                <div className="grid grid-cols-[2fr_auto_3fr] items-center gap-2 lg:gap-4 w-full max-w-[22rem] lg:max-w-2xl">
                    <Frame label="the bytes as pixels">{view(img.ecb, "cipher", "The intercepted ECB ciphertext drawn as pixels")}</Frame>
                    <span className="text-[10px] lg:text-xs text-[#70747d] text-center leading-tight">commonest<br />block<br />→ white</span>
                    <Frame tone="red" label={<span className="inline-flex items-center gap-2"><RoleGlyph role="varga" size={10} /> Varga&apos;s render</span>}>
                        <BitmapView bitmap={mask} tone="red" label="Varga's render: every block that isn't the most common one, in red. The outline of a building." />
                    </Frame>
                </div>
                <div className="text-sm text-center" style={{ color: color.red }}>Not one byte decrypted. The shape came through anyway.</div>
            </div>
        );
    }

    // CTR: AES encrypts a counter, never the plan, and the output is the page
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-6">
            <div className="space-y-1 lg:space-y-2">
                {[0, 1, 2].map((i) => (
                    <motion.div key={i} className="flex items-center gap-1.5 lg:gap-3 text-[10px] lg:text-sm" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: duration.base, ease, delay: i * 0.25 }}>
                        <span className="font-mono tabular-nums px-1 lg:px-1.5 py-0.5 border-[1.5px] border-[#171717] w-[3.5rem] lg:w-20 text-center">n ‖ {i}</span>
                        <span className="text-[#70747d] whitespace-nowrap">→ AES<sub>k</sub> →</span>
                        <HexStrip bytes={img.keystream.slice(16 * i, 16 * i + 16)} tone="secret" />
                    </motion.div>
                ))}
                <div className="text-center text-[#70747d] leading-none">⋮</div>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 lg:gap-3 w-full max-w-[22rem] lg:max-w-2xl">
                <Frame label="plan">{view(img.pixels, "ink", "The museum floor plan")}</Frame>
                <Op>⊕</Op>
                <Frame label="page">{view(img.keystream, "cipher", "The keystream: AES of the counters")}</Frame>
                <Op>=</Op>
                <Frame label="CTR">{view(img.ctr, "cipher", "The floor plan encrypted in CTR mode")}</Frame>
            </div>
            <div className="text-sm lg:text-base"><TeX>{String.raw`c_i = m_i \oplus \mathrm{AES}_k(n \,\|\, i)`}</TeX></div>
        </div>
    );
};

// ---- Step 14: hand-off to chapter 05 ----

const Handoff = () => {
    const data = useMemo(() => ({ ks: driverKeystream(), c: driverCipher(), m: encode(DRIVER_LINE) }), []);
    return (
        <div className="flex flex-col items-center gap-3 lg:gap-8">
            <Cells
                chars={Array.from(DRIVER_LINE)}
                bytes={data.m}
                format="bin"
                caption
                rows={[
                    { key: "page", bytes: data.ks, tone: "secret" },
                    { key: "cipher", bytes: data.c, tone: "cipher" },
                ]}
                label={`${DRIVER_LINE}, its keystream and its ciphertext`}
            />
            <div className="flex items-center gap-2 text-sm" style={{ color: color.red }}>
                <RoleGlyph role="varga" size={11} /> Varga sees the bottom row
            </div>
        </div>
    );
};
