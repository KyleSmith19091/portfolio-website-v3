import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import { ByteView } from "../byte-view";
import { WiretapDiagram, WireMessage } from "../figures/wiretap";
import { RoleGlyph } from "../glyph";
import { KeyChip } from "../key-chip";
import { ScrambleText } from "../scramble-text";
import { Stamp } from "../stamp";
import { color, duration, ease, labelClass } from "../tokens";
import { sealExhibit7 } from "@/lib/crypto-math/exhibit7";

// Step indices of chapter 01's stage (kept in one place so text and visual stay in sync)
export const JOB = {
    varga: 0,
    talk: 1,
    over: 2,
    confidentiality: 3,
    integrity: 4,
    authenticity: 5,
    kerckhoffs: 6,
    key: 7,
    evidence: 8,
    caught: 9,
    machine: 10,
} as const;

export const firstMessages: WireMessage[] = [
    { from: "architect", to: "insider", time: "23:47", text: "Which night is the vault open?" },
    { from: "insider", to: "architect", time: "23:52", text: "Thursday the 21st. 02:10, for seven minutes." },
    { from: "architect", to: "driver", time: "23:58", text: "Loading bay, 02:14. Engine running." },
    { from: "driver", to: "architect", time: "00:03", text: "Exit north, then the ring road." },
];

const MESSAGE = firstMessages[1];

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

// One pinned visual for the whole chapter. The protagonist is a single message:
// first one packet among many on the wiretap, then lifted out as a card that gains
// the three guarantees, splits into method and key, and finally ends up bagged as Exhibit 7.
export const JobVisual = ({ step }: { step: number }) => {
    const network = step <= JOB.over;
    return (
        <div className="relative w-full max-w-3xl">
            <AnimatePresence mode="wait">
                {network ? (
                    <motion.div key="network" {...enter} exit={{ opacity: 0, scale: 0.6, transition: { duration: duration.fast } }}>
                        <WiretapDiagram messages={firstMessages} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="card"
                        initial={{ opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: duration.slow, ease }}
                        className="origin-center"
                    >
                        <MessageCard step={step} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const MessageCard = ({ step }: { step: number }) => {
    const exhibit = useMemo(() => sealExhibit7(), []);
    const evidence = step >= JOB.evidence;
    const encrypted = step >= JOB.confidentiality;

    return (
        <div className="relative mx-auto w-full max-w-lg">
            <motion.div
                className="relative border-[1.5px] border-[#171717] bg-white p-6 lg:p-8 space-y-6"
                layout
                transition={{ duration: duration.base, ease }}
            >
                {/* Evidence tag hole */}
                {evidence && <span aria-hidden className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-[1.5px] border-[#171717] bg-white" />}

                {/* Header */}
                <div className="flex items-center justify-between gap-4">
                    <AnimatePresence mode="wait">
                        {evidence ? (
                            <motion.span key="ev" className={labelClass} {...enter}>Evidence · burner 0417</motion.span>
                        ) : (
                            <motion.span key="msg" className={`${labelClass} flex items-center gap-2`} {...enter}>
                                Message · {MESSAGE.time} <RoleGlyph role={MESSAGE.from} size={10} /> → <RoleGlyph role={MESSAGE.to} size={10} />
                            </motion.span>
                        )}
                    </AnimatePresence>
                    <div className="h-8 flex items-center">
                        {evidence
                            ? <Stamp show size="md" tilt={-4}>Exhibit 7</Stamp>
                            : step >= JOB.integrity && <Stamp show size="sm" tilt={3}>Sealed</Stamp>}
                    </div>
                </div>

                {/* Body */}
                <div className="min-h-[7rem]">
                    <AnimatePresence mode="wait">
                        {evidence ? (
                            <motion.div key="bytes" {...enter} className="space-y-4">
                                <ByteView bytes={exhibit.slice(0, 48)} mode="cipher" format="hex" highlight={step >= JOB.machine ? [0] : []} />
                                <p className="text-sm text-[#70747d]">… {exhibit.length - 48} more bytes</p>
                            </motion.div>
                        ) : (
                            <motion.div key={encrypted ? "enc" : "plain"} {...enter} className="space-y-2">
                                <p className={`text-2xl lg:text-3xl leading-snug tracking-tight ${encrypted ? "font-mono" : ""}`}>
                                    {encrypted ? <ScrambleText text={MESSAGE.text} direction="encrypt" active duration={0.9} /> : MESSAGE.text}
                                </p>
                                {encrypted && <p className="text-sm" style={{ color: color.red }}>What Varga sees</p>}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Signature */}
                <AnimatePresence>
                    {step >= JOB.authenticity && !evidence && (
                        <motion.div {...enter} className="flex items-center gap-3 text-lg">
                            <span className="h-px w-8 bg-[#171717]" />
                            <RoleGlyph role="insider" size={14} variant="secret" />
                            <span>Signed, the Insider</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Guarantees */}
                {!evidence && (
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        <Guarantee on={step >= JOB.confidentiality} name="Confidential" />
                        <Guarantee on={step >= JOB.integrity} name="Intact" />
                        <Guarantee on={step >= JOB.authenticity} name="Authentic" />
                    </div>
                )}

                {/* Evidence status */}
                <AnimatePresence>
                    {step >= JOB.caught && (
                        <motion.div {...enter} className="flex items-center gap-2 text-sm text-[#70747d]">
                            <RoleGlyph role="varga" size={11} /> Contents unknown.
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Kerckhoffs: the method is public, the key is not */}
            <AnimatePresence>
                {(step === JOB.kerckhoffs || step === JOB.key) && (
                    <motion.div {...enter} className="mt-8 grid grid-cols-2 gap-4">
                        <Part label="The method" dim={step === JOB.key}>
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 text-xs uppercase tracking-[0.15em] border-[1.5px] border-[#171717]">
                                AES-256-GCM · public
                            </span>
                        </Part>
                        <Part label="The key" grow={step === JOB.key}>
                            <KeyChip kind="private" role="insider" label="Secret" hex="████████████" />
                        </Part>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Hand-off to chapter 02: one byte, opened up */}
            <AnimatePresence>
                {step >= JOB.machine && (
                    <motion.div {...enter} className="mt-8 flex items-baseline gap-4 font-mono text-2xl lg:text-3xl tabular-nums">
                        <span>{exhibit[0].toString(16).padStart(2, "0")}</span>
                        <span className="text-[#70747d]">=</span>
                        <span className="tracking-[0.15em]">{exhibit[0].toString(2).padStart(8, "0")}</span>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const Guarantee = ({ on, name }: { on: boolean; name: string }) => (
    <motion.div
        className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em]"
        animate={{ opacity: on ? 1 : 0.25 }}
        transition={{ duration: duration.fast, ease }}
    >
        <motion.span
            className="inline-block w-2.5 h-2.5 border-[1.5px] border-[#171717]"
            animate={{ backgroundColor: on ? color.ink : "rgba(0,0,0,0)" }}
        />
        {name}
    </motion.div>
);

const Part = ({ label, dim, grow, children }: { label: string; dim?: boolean; grow?: boolean; children: ReactNode }) => (
    <motion.div
        className="space-y-2 origin-left"
        animate={{ opacity: dim ? 0.25 : 1, scale: grow ? 1.15 : 1 }}
        transition={{ duration: duration.base, ease }}
    >
        <div className={labelClass}>{label}</div>
        {children}
    </motion.div>
);
