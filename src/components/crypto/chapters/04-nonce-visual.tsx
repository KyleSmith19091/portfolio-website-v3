import { motion } from "framer-motion";
import { ReactNode } from "react";
import { KeyChip } from "../key-chip";
import { color, duration, ease, hatchLight, labelClass } from "../tokens";
import { PLAN_LINE, hex } from "@/lib/crypto-math/plan-line";
import { KEY, NONCE_1, NONCE_2, planLine } from "@/lib/crypto-math/nonce-demo";
import { enter } from "./03-visual";

const keyHex = Array.from(KEY, hex).join("");
const bytesHex = (b: Uint8Array) => Array.from(b, hex).join("");
// Long byte strings shortened for display: first and last few bytes
const short = (b: Uint8Array, head: number, tail: number) => `${bytesHex(b.slice(0, head))}…${bytesHex(b.slice(-tail))}`;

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

const Sign = ({ children }: { children: ReactNode }) => <span className="text-[#70747d] text-sm lg:text-xl px-1">{children}</span>;

// The nonce in one figure: the same line sealed twice with the same key and two nonces gives two unrelated ciphertexts
export const NonceIdea = () => {
    const row = (n: typeof NONCE_1, i: number) => (
        <motion.div key={i} {...enter} transition={{ ...enter.transition, delay: i * 0.4 }} className="flex flex-wrap items-center justify-center gap-2 lg:gap-3">
            <KeyChip kind="shared" role="architect" with="insider" label="Key" hex={keyHex} />
            <Sign>+</Sign>
            <Public label={`Nonce ${i + 1}`} value={short(n, 3, 1)} />
            <Sign>→</Sign>
            <Sealed value={short(planLine(n).c, 5, 2)} />
        </motion.div>
    );
    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-10 text-center h-4`}>One key · a new nonce per message</div>
            <div className="flex flex-col items-center gap-4 lg:gap-6">
                <div className="text-base lg:text-2xl tracking-tight">{PLAN_LINE}</div>
                {row(NONCE_1, 0)}
                {row(NONCE_2, 1)}
                <motion.div className="text-xs lg:text-sm text-[#70747d] text-center" initial={false} animate={{ opacity: 1 }} transition={{ delay: 1, duration: duration.base, ease }}>
                    The same line, the same key: two unrelated ciphertexts
                </motion.div>
            </div>
        </div>
    );
};
