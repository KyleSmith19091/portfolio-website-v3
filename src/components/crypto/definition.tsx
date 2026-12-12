import { motion } from "framer-motion";
import { PropsWithChildren } from "react";
import { duration, ease, labelClass } from "./tokens";

type DefinitionProps = PropsWithChildren<{ term: string; symbol?: string }>;

// Introduces a named term the first time it appears
export const Definition = ({ term, symbol, children }: DefinitionProps) => (
    <motion.div
        className="not-prose my-12 grid gap-2 lg:grid-cols-[12rem_1fr] lg:gap-8"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: duration.base, ease }}
    >
        <div className="space-y-1">
            <div className={labelClass}>Definition</div>
            <div className="text-2xl font-medium tracking-tight leading-tight">
                {term}
                {symbol && <span className="ml-2 font-mono text-base text-[#70747d]">{symbol}</span>}
            </div>
        </div>
        <div className="text-base lg:text-lg leading-relaxed">{children}</div>
    </motion.div>
);

// Inline first mention of a term
export const Term = ({ children }: PropsWithChildren) => (
    <span className="font-medium underline decoration-dotted decoration-[#70747d] underline-offset-4">{children}</span>
);
