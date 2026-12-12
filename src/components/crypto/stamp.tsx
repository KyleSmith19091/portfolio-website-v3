import { motion } from "framer-motion";
import { PropsWithChildren } from "react";
import { color } from "./tokens";

type StampProps = PropsWithChildren<{
    tone?: "ink" | "red";
    // Degrees; stamps are never perfectly straight
    tilt?: number;
    // Animate on scroll into view (default) or when this flips
    show?: boolean;
    size?: "sm" | "md" | "lg";
}>;

const sizes = {
    sm: "text-[10px] px-2 py-0.5 border-[1.5px]",
    md: "text-xs px-3 py-1 border-2",
    lg: "text-lg lg:text-2xl px-4 py-1.5 border-[3px]",
};

// Rubber stamp: EXHIBIT 7, AUTHENTIC, TAMPERED, CLASSIFIED
export const Stamp = ({ children, tone = "ink", tilt = -4, show, size = "md" }: StampProps) => {
    const ink = tone === "red" ? color.red : color.ink;
    const target = { opacity: 1, scale: 1, rotate: tilt };
    const from = { opacity: 0, scale: 1.4, rotate: tilt - 6 };

    return (
        <motion.span
            className={`not-prose inline-block font-bold uppercase tracking-[0.15em] leading-none select-none ${sizes[size]}`}
            style={{ color: ink, borderColor: ink, borderStyle: "solid" }}
            initial={from}
            {...(show === undefined
                ? { whileInView: target, viewport: { once: true, margin: "-40px" } }
                : { animate: show ? target : from })}
            transition={{ duration: 0.4, ease: [0.5, 0, 0.2, 1.4] }}
        >
            {children}
        </motion.span>
    );
};
