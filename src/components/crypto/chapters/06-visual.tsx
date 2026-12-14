import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import TeX from "../../math";
import { RoleGlyph } from "../glyph";
import { fingerprint } from "../key-chip";
import { color, duration, ease, labelClass } from "../tokens";
import { HASH_A, HASH_B, MESSAGE, bitsDiffer, catalogueFingerprint, hashPair, signTrace, signedExchange, vargaSwap, verifyTrace, ARCHITECT_SIGNING } from "@/lib/crypto-math/ed25519-demo";
import { encode, hex } from "@/lib/crypto-math/plan-line";

// Step indices for chapter 06's stages (kept in one place so text and visuals stay in sync)
export const ATTACK = { middle: 0, twoKeys: 1, fix: 2 } as const;
export const KEYS = { catalogue: 0, hash: 1 } as const;
export const SIGN = { key: 0, r: 1, s: 2 } as const;
export const CHECK = { equation: 0, why: 1, forge: 2 } as const;
export const END = { signed: 0, handoff: 1 } as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };
const toHex = (b: Uint8Array) => Array.from(b, hex).join("");
const bigHex = (n: bigint) => n.toString(16).padStart(64, "0");

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="w-full max-w-3xl flex flex-col items-center">
        <div className={`${labelClass} mb-4 lg:mb-8 text-center h-4`}>
            <AnimatePresence mode="wait">
                <motion.span key={title} className="inline-block" {...enter}>{title}</motion.span>
            </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">{children}</AnimatePresence>
    </div>
);

const Person = ({ role, name, red }: { role: "architect" | "insider" | "varga"; name: string; red?: boolean }) => (
    <span className="flex flex-col items-center gap-1" style={{ color: red ? color.red : undefined }}>
        <RoleGlyph role={role} size={24} tint={red ? color.red : undefined} />
        <span className="text-[10px] lg:text-xs uppercase tracking-[0.15em]">{name}</span>
    </span>
);

const Wire = ({ label, red, dir = "→" }: { label: ReactNode; red?: boolean; dir?: "→" | "←" }) => (
    <span className="flex flex-col items-center flex-1 min-w-0 gap-1">
        <span className="text-[10px] lg:text-xs whitespace-nowrap" style={{ color: red ? color.red : color.muted }}>{label}</span>
        <span className="w-full flex items-center gap-1" style={{ color: red ? color.red : color.ink }}>
            {dir === "←" && <span>←</span>}
            <span className="flex-1 h-px" style={{ background: red ? color.red : color.ink }} />
            {dir === "→" && <span>→</span>}
        </span>
    </span>
);

const Row = ({ label, children, delay = 0 }: { label: ReactNode; children: ReactNode; delay?: number }) => (
    <motion.div {...enter} transition={{ ...enter.transition, delay }} className="flex items-center justify-between gap-3 w-full">
        <span className="text-sm lg:text-base">{label}</span>
        {children}
    </motion.div>
);

const Val = ({ hexStr, tone = "public" }: { hexStr: string; tone?: "secret" | "public" | "red" }) => (
    <span
        className="font-mono text-[10px] lg:text-xs px-2 py-1"
        style={tone === "secret" ? { background: color.ink, color: color.paper } : { border: `1.5px solid ${tone === "red" ? color.red : color.ink}`, color: tone === "red" ? color.red : color.ink }}
    >
        {fingerprint(hexStr)}
    </span>
);

// ---- Varga in the middle ----

export const AttackVisual = ({ step }: { step: number }) => {
    const titles = ["Varga swaps the public numbers", "Two keys, both shared with Varga", "A signature"];
    return (
        <Frame title={titles[step] ?? ""}>
            {step <= ATTACK.twoKeys ? (
                <motion.div key="mitm" {...enter} className="flex flex-col gap-5 lg:gap-8 w-full max-w-xl">
                    <div className="flex items-end gap-2 lg:gap-3">
                        <Person role="architect" name="Architect" />
                        <Wire label={step === ATTACK.middle ? "A" : "key 1"} />
                        <Person role="varga" name="Varga" red />
                        <Wire label={step === ATTACK.middle ? "her own number, not A" : "key 2"} red />
                        <Person role="insider" name="Insider" />
                    </div>
                    {step === ATTACK.twoKeys && (
                        <motion.div {...enter} className="flex flex-col items-center gap-1 text-xs lg:text-sm">
                            <span className="font-mono">{MESSAGE}</span>
                            <span style={{ color: color.red }}>decrypted with key 1 · read · re-encrypted with key 2</span>
                        </motion.div>
                    )}
                </motion.div>
            ) : (
                <motion.div key="fix" {...enter} className="flex flex-col items-center gap-4 lg:gap-6">
                    <div className="flex items-center gap-3">
                        <span className="px-3 py-1.5 text-xs lg:text-sm" style={{ background: color.ink, color: color.paper }}>sign · secret key</span>
                        <span className="text-xs lg:text-sm text-[#70747d]">only the Architect</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="px-3 py-1.5 text-xs lg:text-sm" style={{ border: `1.5px solid ${color.ink}` }}>check · public key</span>
                        <span className="text-xs lg:text-sm text-[#70747d]">anyone</span>
                    </div>
                </motion.div>
            )}
        </Frame>
    );
};

// ---- The signing key, delivered in advance, and hashes ----

export const KeysVisual = ({ step }: { step: number }) => {
    const fp = useMemo(() => toHex(catalogueFingerprint()), []);
    const hashes = useMemo(() => hashPair(), []);
    const titles = ["The Architect's public key, ahead of time", "A hash: SHA-512"];
    return (
        <Frame title={titles[step] ?? ""}>
            {step === KEYS.catalogue ? (
                <motion.div key="cat" {...enter} className="w-full max-w-sm px-5 py-5 lg:px-7 lg:py-7 flex flex-col gap-3" style={{ border: `1.5px solid ${color.ink}` }}>
                    <span className={labelClass}>Halvorsen Auction House · Spring catalogue</span>
                    <span className="text-base lg:text-xl tracking-tight">Lot 7 · The Lantern Bearer</span>
                    <span className="text-xs lg:text-sm text-[#70747d]">Oil on canvas. Provenance on request.</span>
                    <span className="font-mono text-xs lg:text-sm">ref. <span className="px-1" style={{ background: color.wash }}>{fp.match(/.{4}/g)!.join(" ")}</span></span>
                    <span className="text-[10px] lg:text-xs text-[#70747d]">The reference is a fingerprint of the Architect&apos;s public signing key</span>
                </motion.div>
            ) : (
                <motion.div key="hash" {...enter} className="flex flex-col gap-4 lg:gap-6 w-full max-w-lg">
                    {[{ m: HASH_A, h: hashes.a, other: hashes.b }, { m: HASH_B, h: hashes.b, other: hashes.a }].map(({ m, h, other }, i) => (
                        <motion.div key={m} {...enter} transition={{ ...enter.transition, delay: i * 0.4 }} className="flex flex-col gap-1">
                            <span className="font-mono text-sm lg:text-base">{m}</span>
                            <span className="font-mono text-[10px] lg:text-xs break-all leading-relaxed">
                                {Array.from(h.slice(0, 24), (b, j) => {
                                    const changed = b !== other[j];
                                    return <span key={j} style={{ color: changed ? color.red : color.ink }}>{hex(b)}</span>;
                                })}
                                <span className="text-[#70747d]">… 64 bytes</span>
                            </span>
                        </motion.div>
                    ))}
                    <span className="text-xs lg:text-sm text-[#70747d]">One character changed · {bitsDiffer(hashes.a, hashes.b)} of 512 bits flipped</span>
                </motion.div>
            )}
        </Frame>
    );
};

// ---- Signing ----

export const SignVisual = ({ step }: { step: number }) => {
    const t = useMemo(() => signTrace(ARCHITECT_SIGNING, encode(MESSAGE)), []);
    const titles = ["A signing key", "A one-time number r", "The signature: R and S"];
    return (
        <Frame title={titles[step] ?? ""}>
            <motion.div key="sign" {...enter} className="flex flex-col gap-3 lg:gap-4 w-full max-w-md">
                <span className="font-mono text-sm lg:text-base text-center mb-2">Message: {MESSAGE}</span>
                <Row label={<TeX>{"s"}</TeX>}><Val hexStr={bigHex(t.s)} tone="secret" /></Row>
                <Row label={<TeX>{String.raw`P = s \cdot G`}</TeX>}><Val hexStr={toHex(t.PBytes)} /></Row>
                {step >= SIGN.r && (
                    <>
                        <Row label={<TeX>{String.raw`r = \text{hash}(\text{secret}, \text{message})`}</TeX>} delay={0.1}><Val hexStr={bigHex(t.r)} tone="secret" /></Row>
                        <Row label={<TeX>{String.raw`R = r \cdot G`}</TeX>} delay={0.3}><Val hexStr={toHex(t.RBytes)} /></Row>
                    </>
                )}
                {step >= SIGN.s && (
                    <>
                        <Row label={<TeX>{String.raw`h = \text{hash}(R, P, \text{message})`}</TeX>} delay={0.1}><Val hexStr={bigHex(t.h)} /></Row>
                        <Row label={<TeX>{String.raw`S = r + h \times s`}</TeX>} delay={0.3}><Val hexStr={bigHex(t.S)} /></Row>
                        <motion.div {...enter} transition={{ ...enter.transition, delay: 0.6 }} className="mt-2 pt-3 border-t border-[#171717] flex items-center justify-between">
                            <span className="text-sm lg:text-base">Signature = R, S</span>
                            <span className="text-xs lg:text-sm text-[#70747d]">64 bytes</span>
                        </motion.div>
                    </>
                )}
            </motion.div>
        </Frame>
    );
};

// ---- Checking ----

export const CheckVisual = ({ step }: { step: number }) => {
    const t = useMemo(() => signTrace(ARCHITECT_SIGNING, encode(MESSAGE)), []);
    const ok = useMemo(() => verifyTrace(t.PBytes, encode(MESSAGE), t.signature), [t]);
    const changed = "VAULT OPENS 04:45";
    const bad = useMemo(() => verifyTrace(t.PBytes, encode(changed), t.signature), [t]);
    const titles = ["The check", "Why it works", "A changed message"];
    const sides = (c: typeof ok, msg: string) => (
        <motion.div key={msg} {...enter} className="flex flex-col gap-3 lg:gap-4 w-full max-w-md">
            <span className="font-mono text-sm lg:text-base text-center mb-2">Message: {msg}</span>
            <Row label={<TeX>{"h"}</TeX>}><Val hexStr={bigHex(c.h)} tone={c.valid ? "public" : "red"} /></Row>
            <Row label={<TeX>{String.raw`S \cdot G`}</TeX>} delay={0.2}><Val hexStr={toHex(c.lhs)} /></Row>
            <Row label={<TeX>{String.raw`R + h \cdot P`}</TeX>} delay={0.4}><Val hexStr={toHex(c.rhs)} tone={c.valid ? "public" : "red"} /></Row>
            <motion.span {...enter} transition={{ ...enter.transition, delay: 0.7 }} className="text-center text-base lg:text-lg" style={{ color: c.valid ? color.ink : color.red }}>
                {c.valid ? "✓ Equal: the Architect signed this" : "✗ Not equal: rejected"}
            </motion.span>
        </motion.div>
    );
    return (
        <Frame title={titles[step] ?? ""}>
            {step === CHECK.equation && sides(ok, MESSAGE)}
            {step === CHECK.why && (
                <motion.div key="why" {...enter} className="flex flex-col items-start gap-2 lg:gap-3 text-sm lg:text-xl">
                    {[
                        String.raw`S \cdot G = (r + h \times s) \cdot G`,
                        String.raw`\phantom{S \cdot G} = r \cdot G + h \cdot (s \cdot G)`,
                        String.raw`\phantom{S \cdot G} = R + h \cdot P`,
                    ].map((l, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.4, duration: duration.base, ease }}><TeX>{l}</TeX></motion.div>
                    ))}
                </motion.div>
            )}
            {step === CHECK.forge && sides(bad, changed)}
        </Frame>
    );
};

// ---- Back to the exchange ----

export const EndVisual = ({ step }: { step: number }) => {
    const e = useMemo(() => signedExchange(), []);
    const v = useMemo(() => vargaSwap(), []);
    const titles = ["The Architect signs A", "Every piece"];
    return (
        <Frame title={titles[step] ?? ""}>
            {step === END.signed ? (
                <motion.div key="signed" {...enter} className="flex flex-col gap-4 lg:gap-6 w-full max-w-xl">
                    <div className="flex items-center gap-2 lg:gap-3">
                        <Person role="architect" name="Architect" />
                        <Wire label={<>A + signature</>} />
                        <Person role="insider" name="Insider" />
                        <span className="text-sm lg:text-base whitespace-nowrap">{e.check.valid ? "✓ accept" : "✗"}</span>
                    </div>
                    <div className="flex items-center gap-2 lg:gap-3">
                        <Person role="varga" name="Varga" red />
                        <Wire label="her number + her signature" red />
                        <Person role="insider" name="Insider" />
                        <span className="text-sm lg:text-base whitespace-nowrap" style={{ color: color.red }}>{v.check.valid ? "✓" : "✗ reject"}</span>
                    </div>
                    <span className="text-xs lg:text-sm text-[#70747d] text-center">Both checked against the key from the catalogue</span>
                </motion.div>
            ) : (
                <motion.div key="pieces" {...enter} className="flex flex-wrap justify-center gap-2 lg:gap-3 max-w-md">
                    {["AES", "Nonce", "X25519", "Ed25519"].map((p, i) => (
                        <motion.span key={p} {...enter} transition={{ ...enter.transition, delay: i * 0.2 }} className="px-3 py-1.5 text-xs lg:text-sm uppercase tracking-[0.15em]" style={{ border: `1.5px solid ${color.ink}` }}>{p}</motion.span>
                    ))}
                </motion.div>
            )}
        </Frame>
    );
};
