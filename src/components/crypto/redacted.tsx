import { motion, useInView } from "framer-motion";
import { PropsWithChildren, useRef } from "react";
import { color, duration, ease } from "./tokens";

type RedactedProps = PropsWithChildren<{
    // Controlled reveal; if omitted the bar stays (pass "inView" to wipe on scroll)
    revealed?: boolean | "inView";
    delay?: number;
    tone?: "ink" | "red";
}>;

// Inline redaction bar over text. The bar wipes away to the right when revealed.
export const Redacted = ({ children, revealed = false, delay = 0, tone = "ink" }: RedactedProps) => {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true, margin: "-80px" });
    const open = revealed === "inView" ? inView : revealed;

    return (
        <span ref={ref} className="relative inline-block align-baseline">
            <span style={{ visibility: open ? "visible" : "hidden" }}>{children}</span>
            <motion.span
                aria-hidden
                className="absolute inset-x-[-2px] top-[0.12em] bottom-[0.02em] origin-right"
                style={{ background: tone === "red" ? color.red : color.ink }}
                initial={false}
                animate={{ scaleX: open ? 0 : 1 }}
                transition={{ duration: duration.base, delay, ease }}
            />
        </span>
    );
};
