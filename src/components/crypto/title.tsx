import { motion } from "framer-motion";
import { ease } from "./tokens";

type RisingTitleProps = { text: string; delay?: number; className?: string };

// Masked letter rise (like MaskedTitle) but wraps on words, for multi-word titles.
// Used for the article masthead only; chapters have no visible headings (DESIGN.md §6).
export const RisingTitle = ({ text, delay = 0.1, className = "text-5xl lg:text-8xl" }: RisingTitleProps) => {
    let n = 0;
    return (
        <motion.h2
            className={`flex flex-wrap gap-x-[0.25em] leading-[0.9] tracking-tighter font-medium ${className}`}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
        >
            {text.split(" ").map((word, w) => (
                <span key={w} className="inline-flex">
                    {word.split("").map((letter, i) => {
                        const k = n++;
                        return (
                            <span key={i} className="inline-block overflow-hidden leading-[1.1] pb-[0.08em] -mb-[0.08em] px-[0.08em] -mx-[0.08em]">
                                <motion.span
                                    className="inline-block"
                                    variants={{ hidden: { y: "110%" }, visible: { y: "0%" } }}
                                    transition={{ duration: 1.0, delay: delay + k * 0.03, ease }}
                                >
                                    {letter}
                                </motion.span>
                            </span>
                        );
                    })}
                </span>
            ))}
        </motion.h2>
    );
};
