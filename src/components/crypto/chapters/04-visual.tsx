import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import TeX from "../../math";
import { KeyChip } from "../key-chip";
import { RoleGlyph } from "../glyph";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { PLAN_LINE, hex } from "@/lib/crypto-math/plan-line";
import { substituted } from "@/lib/crypto-math/sbox-demo";
import { KEY, NONCE_1, NONCE_2, NONCE_3, counterBlocks, keystreamPictures, planLine } from "@/lib/crypto-math/nonce-demo";
import { Op, Pic, Row, Silhouette, enter } from "./03-visual";

// Step indices of chapter 04's stage (kept in one place so text and visual stay in sync)
export const STEP = {
    recap: 0,
    idea: 1,
    public: 2,
    ctr: 3,
    choose: 4,
    reuse: 5,
    counter: 6,
    everywhere: 7,
    sharing: 8,
} as const;

const sceneFor = (step: number) => String(step);

const title = (step: number) => {
    switch (step) {
        case STEP.recap: return "Same key · equal bytes still match";
        case STEP.idea: return "One key · a new nonce per message";
        case STEP.public: return "What Varga intercepts";
        case STEP.ctr: return "Counter mode · growing a keystream";
        case STEP.choose: return "Picking a nonce";
        case STEP.reuse: return "The same nonce, twice";
        case STEP.counter: return "Inside one message";
        case STEP.everywhere: return "AES, in real life";
        case STEP.sharing: return "But first, the key";
        default: return "";
    }
};

const keyHex = Array.from(KEY, hex).join("");
const bytesHex = (b: Uint8Array) => Array.from(b, hex).join("");
// Long byte strings shortened for display: first and last few bytes
const short = (b: Uint8Array, head = 4, tail = 2) => `${bytesHex(b.slice(0, head))}…${bytesHex(b.slice(-tail))}`;

// One pinned visual for the chapter: the silhouette, the nonce idea, counter mode, then Varga's
// trick failing with fresh nonces and working again with a reused one.
export const NonceVisual = ({ step }: { step: number }) => {
    const data = useMemo(() => ({ sub: substituted(), ks: keystreamPictures() }), []);
    const scene = sceneFor(step);

    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-10 text-center h-4`}>
                <AnimatePresence mode="wait">
                    <motion.span key={title(step)} className="inline-block" {...enter}>{title(step)}</motion.span>
                </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
                <motion.div key={scene} className="w-full flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast, ease }}>
                    {step === STEP.recap && <Silhouette data={data.sub} />}
                    {step === STEP.idea && <Idea />}
                    {step === STEP.public && <Packet />}
                    {step === STEP.ctr && <Counter />}
                    {step === STEP.choose && <Choose />}
                    {step === STEP.reuse && <Reuse data={data.ks} />}
                    {step === STEP.counter && <StuckCounter data={data.ks} />}
                    {step === STEP.everywhere && <Everywhere />}
                    {step === STEP.sharing && <Sharing />}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

// ---- Small pieces ----

// A public value: outlined, monospace (the visual grammar's "public" tone)
const Public = ({ label, value }: { label: string; value: string }) => (
    <span className="inline-flex items-center gap-2 px-2.5 py-1 text-[10px] lg:text-xs" style={{ border: `1.5px solid ${color.ink}` }}>
        <span className="uppercase tracking-[0.15em]">{label}</span>
        <span className="font-mono">{value}</span>
    </span>
);

// Ciphertext: hatched, monospace
const Sealed = ({ value }: { value: string }) => (
    <span className="inline-flex items-center px-2.5 py-1 font-mono text-[10px] lg:text-xs" style={{ backgroundImage: hatchLight, outline: `1px solid ${color.faint}` }}>{value}</span>
);

const Arrow = () => <span className="text-[#70747d] text-sm lg:text-xl px-1">→</span>;

const Plus = () => <span className="text-[#70747d] text-sm lg:text-xl">+</span>;

const Note = ({ children, delay = 0.8 }: { children: ReactNode; delay?: number }) => (
    <motion.div className="text-xs lg:text-sm text-[#70747d] text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay, duration: duration.base, ease }}>{children}</motion.div>
);

// ---- Scenes ----

// The same message sealed twice, with the same key and two nonces: two unrelated ciphertexts
const Idea = () => {
    const a = planLine(NONCE_1).c;
    const b = planLine(NONCE_2).c;
    const row = (n: Uint8Array, c: Uint8Array, i: number) => (
        <motion.div key={i} {...enter} transition={{ ...enter.transition, delay: i * 0.4 }} className="flex flex-wrap items-center justify-center gap-2 lg:gap-3">
            <KeyChip kind="shared" role="architect" with="insider" label="Key" hex={keyHex} />
            <Plus />
            <Public label={`Nonce ${i + 1}`} value={short(n, 3, 1)} />
            <Arrow />
            <Sealed value={short(c, 5, 2)} />
        </motion.div>
    );
    return (
        <div className="flex flex-col items-center gap-4 lg:gap-6">
            <div className="text-base lg:text-2xl tracking-tight">{PLAN_LINE}</div>
            {row(NONCE_1, a, 0)}
            {row(NONCE_2, b, 1)}
            <Note delay={1}>The same line, the same key: two unrelated ciphertexts</Note>
        </div>
    );
};

// What goes over the wire: the nonce in the clear, the ciphertext after it. The key stays home.
const Packet = () => {
    const { c } = planLine(NONCE_1);
    return (
        <div className="flex flex-col items-center gap-5 lg:gap-8">
            <motion.div {...enter} className="flex flex-col items-center gap-2">
                <span className={labelClass}>Sent over the network</span>
                <div className="flex items-stretch">
                    <Public label="Nonce" value={bytesHex(NONCE_1)} />
                    <Sealed value={bytesHex(c)} />
                </div>
                <div className="flex w-full justify-between text-[10px] lg:text-xs text-[#70747d]">
                    <span>public · Varga reads it</span>
                    <span>noise without the key</span>
                </div>
            </motion.div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 0.6 }} className="flex flex-col items-center gap-2">
                <KeyChip kind="shared" role="architect" with="insider" label="Key" hex={keyHex} />
                <span className="text-[10px] lg:text-xs text-[#70747d]">never sent · only the Architect and the Insider have it</span>
            </motion.div>
        </div>
    );
};

// AES(key, nonce ‖ counter) for counters 0, 1, 2: each buys 16 bytes of keystream
const Counter = () => {
    const blocks = counterBlocks(NONCE_1, 3);
    return (
        <div className="flex flex-col items-center gap-2.5 lg:gap-4">
            {blocks.map(({ i, input, output }) => (
                <motion.div key={i} {...enter} transition={{ ...enter.transition, delay: i * 0.4 }} className="flex items-center gap-1.5 lg:gap-3">
                    <span className="inline-flex font-mono text-[10px] lg:text-sm" style={{ border: `1.5px solid ${color.ink}` }}>
                        <span className="px-1.5 lg:px-2 py-1">{short(input.slice(0, 12), 3, 1)}</span>
                        <span className="px-1.5 lg:px-2 py-1 font-semibold" style={{ background: color.wash, borderLeft: `1px solid ${color.ink}` }}>{bytesHex(input.slice(12))}</span>
                    </span>
                    <Arrow />
                    <span className="inline-flex items-center px-2 py-1 text-[10px] lg:text-xs uppercase tracking-[0.15em] text-white" style={{ background: color.ink }}>AES · key</span>
                    <Arrow />
                    <span className="font-mono text-[10px] lg:text-sm px-1.5 py-1" style={{ background: color.ink, color: color.paper }}>{short(output, 4, 2)}</span>
                </motion.div>
            ))}
            <div className="flex w-full max-w-md justify-between text-[10px] lg:text-xs text-[#70747d] px-1">
                <span>nonce ‖ <span className="text-[#171717]">counter</span></span>
                <span>16 bytes of keystream each</span>
            </div>
            <Note delay={1.4}>Laid end to end: as much keystream as the message needs</Note>
        </div>
    );
};

// Two ways to never repeat: count, or pick at random from 2^96
const Choose = () => {
    const counted = [1, 2, 3].map((n) => {
        const b = new Uint8Array(12);
        new DataView(b.buffer).setUint32(8, n);
        return b;
    });
    const random = [NONCE_1, NONCE_2, NONCE_3];
    const column = (name: string, list: Uint8Array[], delay: number) => (
        <motion.div {...enter} transition={{ ...enter.transition, delay }} className="flex flex-col items-center gap-1.5 lg:gap-2">
            <span className={labelClass}>{name}</span>
            {list.map((b, i) => <Public key={i} label={`#${i + 1}`} value={short(b, 2, 3)} />)}
            <span className="font-mono text-[10px] lg:text-xs text-[#70747d]">…</span>
        </motion.div>
    );
    return (
        <div className="flex flex-col items-center gap-5 lg:gap-8">
            <div className="flex flex-wrap justify-center gap-8 lg:gap-14">
                {column("Count", counted, 0)}
                {column("Random", random, 0.4)}
            </div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 0.9 }} className="text-sm lg:text-xl"><TeX>{String.raw`2^{96} \approx 79\,000\,000\,000\,000\,000\,000\,000\,000\,000`}</TeX></motion.div>
        </div>
    );
};

// Same nonce for both drawings: one keystream under both, and it cancels in c₁ ⊕ c₂
const Reuse = ({ data }: { data: ReturnType<typeof keystreamPictures> }) => (
    <div className="flex flex-col items-center gap-3 lg:gap-5">
        <Row>
            <Pic bitmap={data.m1} label="Floor plan" /><Op>⊕</Op><Pic bitmap={data.counting} label="Keystream · nonce 1" /><Op>=</Op><Pic bitmap={data.c1} label="c₁" tone="cipher" />
        </Row>
        <Row>
            <Pic bitmap={data.m2} label="Escape route" /><Op>⊕</Op><Pic bitmap={data.counting} label="Keystream · nonce 1" /><Op>=</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" />
        </Row>
        <motion.div {...enter} transition={{ ...enter.transition, delay: 0.8 }}>
            <Row>
                <Pic bitmap={data.c1} label="c₁" tone="cipher" /><Op>⊕</Op><Pic bitmap={data.c2} label="c₂" tone="cipher" /><Op>=</Op><Pic bitmap={data.overlay} label="Both drawings" tone="red" />
            </Row>
        </motion.div>
    </div>
);

// One message, counter stuck at 0 vs counting: the stuck keystream repeats every row and the plan shows
const StuckCounter = ({ data }: { data: ReturnType<typeof keystreamPictures> }) => (
    <div className="flex flex-col items-center gap-3 lg:gap-5">
        <div className="flex flex-col items-center gap-1">
            <span className={labelClass}>Counter stuck at 0</span>
            <Row>
                <Pic bitmap={data.m1} label="Floor plan" /><Op>⊕</Op><Pic bitmap={data.stuck} label="Same 16 bytes, repeated" /><Op>=</Op><Pic bitmap={data.sealedStuck} label="Plan shows through" tone="red" />
            </Row>
        </div>
        <motion.div {...enter} transition={{ ...enter.transition, delay: 0.8 }} className="flex flex-col items-center gap-1">
            <span className={labelClass}>Counter 0, 1, 2…</span>
            <Row>
                <Pic bitmap={data.m1} label="Floor plan" /><Op>⊕</Op><Pic bitmap={data.counting} label="New 16 bytes each block" /><Op>=</Op><Pic bitmap={data.sealedCounting} label="Noise" tone="cipher" />
            </Row>
        </motion.div>
    </div>
);

// Where the reader already uses this every day
const Everywhere = () => {
    const uses = [
        { name: "https://", what: "every secure website" },
        { name: "Signal", what: "messages" },
        { name: "WhatsApp", what: "messages" },
    ];
    return (
        <div className="flex flex-col items-stretch gap-2.5 lg:gap-4 w-full max-w-sm">
            {uses.map((u, i) => (
                <motion.div key={u.name} {...enter} transition={{ ...enter.transition, delay: i * 0.3 }} className="flex items-center justify-between gap-3 px-3 py-2.5 lg:px-4 lg:py-3" style={{ border: `1.5px solid ${color.ink}` }}>
                    <span className="flex flex-col">
                        <span className="text-base lg:text-xl tracking-tight">{u.name}</span>
                        <span className="text-[10px] lg:text-xs text-[#70747d]">{u.what}</span>
                    </span>
                    <span className="inline-flex items-center px-2 py-1 text-[10px] lg:text-xs uppercase tracking-[0.15em] text-white" style={{ background: color.ink }}>AES</span>
                </motion.div>
            ))}
        </div>
    );
};

// The chicken and egg: the key has to cross the wire Varga is tapping, before there's any encryption
const Sharing = () => {
    const person = (role: "architect" | "insider", name: string) => (
        <span className="flex flex-col items-center gap-1.5">
            <RoleGlyph role={role} size={28} />
            <span className="text-[10px] lg:text-xs uppercase tracking-[0.15em]">{name}</span>
        </span>
    );
    return (
        <div className="flex flex-col items-center gap-6 lg:gap-10 w-full max-w-lg">
            <div className="flex items-center w-full gap-2 lg:gap-4">
                {person("architect", "Architect")}
                <div className="relative flex-1 h-16 flex items-center">
                    <div className="w-full h-px" style={{ background: color.ink }} />
                    <motion.span className="absolute top-1/2 -translate-y-1/2" initial={{ left: "0%" }} animate={{ left: ["0%", "70%"] }} transition={{ duration: 2.4, ease, repeat: Infinity, repeatDelay: 0.6 }}>
                        <KeyChip kind="shared" role="architect" with="insider" label="Key" />
                    </motion.span>
                    <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 flex flex-col items-center gap-1">
                        <RoleGlyph role="varga" size={18} tint={color.red} />
                        <span className="text-[10px] lg:text-xs text-[#d7261e] whitespace-nowrap">Varga copies it</span>
                    </span>
                </div>
                {person("insider", "Insider")}
            </div>
            <motion.div {...enter} transition={{ ...enter.transition, delay: 0.8 }} className="mt-6 flex items-center gap-2 lg:gap-3 text-xs lg:text-sm">
                <span className="px-2.5 py-1.5" style={{ border: `1.5px solid ${color.ink}` }}>AES needs a shared key</span>
                <span className="flex flex-col text-[#70747d] leading-none"><span>→</span><span>←</span></span>
                <span className="px-2.5 py-1.5" style={{ border: `1.5px solid ${color.ink}` }}>sharing the key needs AES</span>
            </motion.div>
        </div>
    );
};
