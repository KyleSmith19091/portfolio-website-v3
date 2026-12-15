import { AnimatePresence, motion } from "framer-motion";
import { ReactNode } from "react";
import { WiretapDiagram, WireMessage } from "../figures/wiretap";
import { RoleGlyph } from "../glyph";
import { KeyChip } from "../key-chip";
import { ScrambleText } from "../scramble-text";
import { Stamp } from "../stamp";
import { color, duration, ease, labelClass } from "../tokens";

// Step indices of chapter 01's stage (kept in one place so text and visual stay in sync)
export const JOB = {
    varga: 0,
    talk: 1,
    over: 2,
    guarantees: 3,
    kerckhoffs: 4,
} as const;

export const firstMessages: WireMessage[] = [
    { from: "architect", to: "insider", time: "23:47", text: "Which night is the vault open?" },
    { from: "insider", to: "architect", time: "23:52", text: "Thursday the 21st. 02:10, for seven minutes." },
    { from: "architect", to: "driver", time: "23:58", text: "Loading bay, 02:14. Engine running." },
    { from: "driver", to: "architect", time: "00:03", text: "Exit north, then the ring road." },
];

const MESSAGE = firstMessages[1];

const enter = { initial: false, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };

// One visual for the whole chapter, shown after each step. The protagonist is a single message:
// first one packet among many on the wiretap, then lifted out as a card that gains
// all three guarantees, then splits into method and key.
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
                        initial={false}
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
    const shown = step >= JOB.guarantees ? 3 : 0;
    const encrypted = shown >= 1;

    return (
        <div className="relative mx-auto w-full max-w-lg">
            <motion.div
                className="relative border-[1.5px] border-[#171717] bg-white p-6 lg:p-8 space-y-6"
                layout
                transition={{ duration: duration.base, ease }}
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-4">
                    <span className={`${labelClass} flex items-center gap-2`}>
                        Message · {MESSAGE.time} <RoleGlyph role={MESSAGE.from} size={10} /> → <RoleGlyph role={MESSAGE.to} size={10} />
                    </span>
                    <div className="h-8 flex items-center">
                        {shown >= 2 && <Stamp show size="sm" tilt={3}>Sealed</Stamp>}
                    </div>
                </div>

                {/* Body */}
                <div className="min-h-[7rem]">
                    <AnimatePresence mode="wait">
                        <motion.div key={encrypted ? "enc" : "plain"} {...enter} className="space-y-2">
                            <p className={`text-2xl lg:text-3xl leading-snug tracking-tight ${encrypted ? "font-mono" : ""}`}>
                                {encrypted ? <ScrambleText text={MESSAGE.text} direction="encrypt" active duration={0.9} /> : MESSAGE.text}
                            </p>
                            {encrypted && <p className="text-sm" style={{ color: color.red }}>What Varga sees</p>}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Signature: always takes its space, fades in, so the card never changes height */}
                <motion.div
                    className="flex items-center gap-3 text-lg"
                    initial={false}
                    animate={{ opacity: shown >= 3 ? 1 : 0, y: shown >= 3 ? 0 : 8 }}
                    transition={{ duration: duration.base, ease }}
                    aria-hidden={shown < 3}
                >
                    <span className="h-px w-8 bg-[#171717]" />
                    <RoleGlyph role="insider" size={14} variant="secret" />
                    <span>Signed, the Insider</span>
                </motion.div>

                {/* Guarantees */}
                <div className="grid grid-cols-3 gap-3 pt-2">
                    <Guarantee on={shown >= 1} name="Confidential" />
                    <Guarantee on={shown >= 2} name="Intact" />
                    <Guarantee on={shown >= 3} name="Authentic" />
                </div>
            </motion.div>

            {/* Kerckhoffs: the method is public, the key is not */}
            <AnimatePresence>
                {step >= JOB.kerckhoffs && (
                    <motion.div {...enter} className="mt-8 grid grid-cols-2 gap-4">
                        <Part label="The method">
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 text-xs uppercase tracking-[0.15em] border-[1.5px] border-[#171717]">
                                AES-256-GCM · public
                            </span>
                        </Part>
                        <Part label="The key">
                            <KeyChip kind="private" role="insider" label="Secret" hex="████████████" />
                        </Part>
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

const Part = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="space-y-2">
        <div className={labelClass}>{label}</div>
        {children}
    </div>
);
