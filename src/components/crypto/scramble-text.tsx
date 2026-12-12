import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cipherGlyphs } from "./tokens";

type ScrambleTextProps = {
    text: string;
    // "decrypt": noise settles into text. "encrypt": text dissolves into noise and stays scrambled.
    direction?: "decrypt" | "encrypt";
    // Seconds for the whole effect
    duration?: number;
    delay?: number;
    // Start when in view (default) or when this flips true
    active?: boolean;
    className?: string;
};

const noise = () => cipherGlyphs[Math.floor(Math.random() * cipherGlyphs.length)];
// Deterministic so server and client render the same first frame
const scrambleAll = (text: string) =>
    text.split("").map((ch, i) => (ch === " " ? " " : cipherGlyphs[(ch.charCodeAt(0) * 7 + i * 13) % cipherGlyphs.length])).join("");

// The signature decrypt effect: characters cycle through cipher glyphs, then settle left to right
export const ScrambleText = ({ text, direction = "decrypt", duration = 1.2, delay = 0, active, className }: ScrambleTextProps) => {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true, margin: "-60px" });
    const reduced = useReducedMotion();
    const run = active ?? inView;
    const [shown, setShown] = useState(direction === "decrypt" ? scrambleAll(text) : text);

    useEffect(() => {
        if (!run) return;
        if (reduced) {
            setShown(direction === "decrypt" ? text : scrambleAll(text));
            return;
        }
        let raf = 0;
        let start = 0;
        const tick = (t: number) => {
            if (!start) start = t + delay * 1000;
            const p = Math.min(1, Math.max(0, (t - start) / (duration * 1000)));
            // Settle front: chars before it are final, after it are noise (or the reverse for encrypt)
            const front = p * text.length;
            setShown(
                text.split("").map((ch, i) => {
                    if (ch === " ") return " ";
                    const settled = direction === "decrypt" ? i < front : i >= front;
                    return settled ? ch : noise();
                }).join("")
            );
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [run, text, direction, duration, delay, reduced]);

    return (
        <span ref={ref} className={className} aria-label={direction === "decrypt" ? text : undefined}>
            <span aria-hidden>{shown}</span>
        </span>
    );
};
