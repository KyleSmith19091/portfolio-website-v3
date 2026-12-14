import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import { fingerprint } from "../key-chip";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { protocol } from "@/lib/crypto-math/finale-demo";
import { hex } from "@/lib/crypto-math/plan-line";

// Step indices for chapter 07's stages (kept in one place so text and visuals stay in sync)
export const ASSEMBLE = { signing: 0, exchange: 1, key: 2, seal: 3 } as const;
export const RECAP = { jobs: 0, browser: 1, hidden: 2 } as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };
const toHex = (b: Uint8Array) => Array.from(b, hex).join("");

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="w-full max-w-3xl flex flex-col items-center">
        <div className={`${labelClass} mb-4 lg:mb-8 text-center h-4`}>
            <AnimatePresence mode="wait">
                <motion.span key={title} className="inline-block" {...enter}>{title}</motion.span>
            </AnimatePresence>
        </div>
        {children}
    </div>
);

const Val = ({ v, tone = "public" }: { v: Uint8Array; tone?: "public" | "secret" | "cipher" }) => (
    <span
        className="font-mono text-[10px] lg:text-xs px-1.5 py-0.5"
        style={tone === "secret" ? { background: color.ink, color: color.paper } : tone === "cipher" ? { backgroundImage: hatchLight, outline: `1px solid ${color.faint}` } : { border: `1.5px solid ${color.ink}` }}
    >
        {fingerprint(toHex(v))}
    </span>
);

// ---- The whole protocol, one stage per row ----

export const AssembleVisual = ({ step }: { step: number }) => {
    const p = useMemo(() => protocol(), []);
    const rows: { name: string; what: string; body: ReactNode }[] = [
        {
            name: "Ed25519",
            what: "ahead of time: signing keys, swapped in person",
            body: <><Val v={p.signing.architect} /><Val v={p.signing.insider} /></>,
        },
        {
            name: "X25519 + Ed25519",
            what: "fresh public numbers, each one signed",
            body: <><Val v={p.exchange.A} /><span className="text-[10px] lg:text-xs">✓</span><Val v={p.exchange.B} /><span className="text-[10px] lg:text-xs">✓</span></>,
        },
        {
            name: "Hash",
            what: "shared secret → 32-byte AES key",
            body: <><Val v={p.shared} tone="secret" /><span className="text-[#70747d]">→</span><Val v={p.key} tone="secret" /></>,
        },
        {
            name: "AES-GCM",
            what: "nonce + message + tag",
            body: <><Val v={p.nonce} /><Val v={p.ciphertext} tone="cipher" /><span className="font-mono text-[10px] lg:text-xs px-1.5 py-0.5" style={{ background: color.wash }}>{fingerprint(toHex(p.tag))}</span></>,
        },
    ];
    return (
        <Frame title="The whole protocol">
            <div className="flex flex-col gap-3 lg:gap-5 w-full max-w-xl">
                {rows.map((r, i) => (
                    <motion.div
                        key={r.name}
                        className="flex flex-col gap-1.5 px-3 py-2.5 lg:px-4 lg:py-3"
                        animate={{ opacity: i <= step ? 1 : 0.15, borderColor: i === step ? color.ink : color.faint }}
                        style={{ border: "1.5px solid" }}
                        transition={{ duration: duration.fast, ease }}
                    >
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm lg:text-base">{i + 1} · {r.name}</span>
                            <span className="text-[10px] lg:text-xs text-[#70747d] text-right">{r.what}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">{r.body}</div>
                    </motion.div>
                ))}
            </div>
        </Frame>
    );
};

// ---- What each piece bought them ----

export const RecapVisual = ({ step }: { step: number }) => {
    const titles = ["One job each", "Every https:// page", "What encryption doesn't hide"];
    return (
        <Frame title={titles[step] ?? ""}>
            <AnimatePresence mode="wait">
                {step === RECAP.jobs && (
                    <motion.div key="jobs" {...enter} className="flex flex-col gap-2 w-full max-w-md">
                        {[
                            ["AES", "nobody else can read it"],
                            ["Nonce", "one key, many messages"],
                            ["GCM tag", "nobody can change it unnoticed"],
                            ["X25519", "a shared key without meeting"],
                            ["Ed25519", "proof of who sent it"],
                        ].map(([name, job], i) => (
                            <motion.div key={name} {...enter} transition={{ ...enter.transition, delay: i * 0.15 }} className="flex items-center justify-between gap-4 pb-2 border-b border-[#c4c7cc]">
                                <span className="text-sm lg:text-lg">{name}</span>
                                <span className="text-xs lg:text-sm text-[#70747d] text-right">{job}</span>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
                {step === RECAP.browser && (
                    <motion.div key="browser" {...enter} className="flex flex-col gap-2 w-full max-w-md">
                        <div className="px-3 py-2 font-mono text-xs lg:text-sm" style={{ border: `1.5px solid ${color.ink}` }}>https://</div>
                        {["X25519 · agree a key", "Signature · prove the site is real", "AES-GCM · everything after"].map((t, i) => (
                            <motion.span key={t} {...enter} transition={{ ...enter.transition, delay: 0.2 + i * 0.2 }} className="text-sm lg:text-base pl-3">{t}</motion.span>
                        ))}
                    </motion.div>
                )}
                {step === RECAP.hidden && (
                    <motion.div key="last" {...enter} className="flex flex-col items-center gap-3">
                        {["who", "when", "how much", "from where"].map((w, i) => (
                            <motion.span key={w} {...enter} transition={{ ...enter.transition, delay: i * 0.2 }} className="text-base lg:text-2xl" style={{ color: color.red }}>{w}</motion.span>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </Frame>
    );
};
