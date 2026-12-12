import { motion } from "framer-motion";
import { KeyboardEvent, ReactNode, useState } from "react";
import Math from "../math";
import { Control } from "./figure";
import { pad } from "../editorial";
import { duration, ease, labelClass } from "./tokens";

export type DerivationStep = {
    // KaTeX source for this line
    tex: string;
    // Why this move is allowed / what it means
    note: ReactNode;
};

type DerivationProps = {
    title?: string;
    steps: DerivationStep[];
};

// Stepped, annotated maths. Past and current lines are ink, future lines faint; the current note is shown alongside.
export const Derivation = ({ title, steps }: DerivationProps) => {
    const [current, setCurrent] = useState(0);
    const last = steps.length - 1;
    const go = (i: number) => setCurrent(Math_clamp(i, 0, last));

    const onKey = (e: KeyboardEvent) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(current + 1); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(current - 1); }
    };

    return (
        <div
            className="not-prose my-12 border-y border-[#171717] py-6 outline-none"
            tabIndex={0}
            onKeyDown={onKey}
            aria-label={title ? `Derivation: ${title}` : "Derivation"}
        >
            <div className="flex items-center justify-between gap-4 mb-6">
                <span className={labelClass}>Derivation{title ? ` · ${title}` : ""}</span>
                <span className={`${labelClass} tabular-nums`}>Step {pad(current + 1)} / {pad(steps.length)}</span>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_18rem] lg:gap-10">
                <ol className="space-y-1">
                    {steps.map((s, i) => (
                        <motion.li
                            key={i}
                            onClick={() => go(i)}
                            className="relative pl-5 py-1.5 overflow-x-auto [&_.katex-display]:!my-1 [&_.katex-display]:!text-left [&_.katex-display>.katex]:!text-left"
                            animate={{ opacity: i <= current ? 1 : 0.18 }}
                            transition={{ duration: duration.fast, ease }}
                        >
                            <motion.span
                                aria-hidden
                                className="absolute left-0 top-1 bottom-1 w-[2px] bg-[#171717] origin-top"
                                animate={{ scaleY: i === current ? 1 : 0, opacity: i === current ? 1 : 0 }}
                                transition={{ duration: duration.fast, ease }}
                            />
                            <Math display>{s.tex}</Math>
                        </motion.li>
                    ))}
                </ol>

                <div className="lg:border-l lg:border-[#c4c7cc] lg:pl-6 flex flex-col justify-between gap-6">
                    <motion.div
                        key={current}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: duration.fast, ease }}
                        className="text-base leading-relaxed"
                    >
                        <div className={`${labelClass} mb-2`}>Why</div>
                        {steps[current].note}
                    </motion.div>
                    <div className="flex gap-2">
                        <Control onClick={() => go(current - 1)} disabled={current === 0}>← Prev</Control>
                        <Control onClick={() => go(current + 1)} disabled={current === last}>Next →</Control>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Math_clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
