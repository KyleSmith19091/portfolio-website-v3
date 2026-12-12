import { motion, MotionValue, useInView, useScroll, useTransform } from "framer-motion";
import { ReactNode, useEffect, useRef, useState } from "react";
import { duration, ease, labelClass } from "./tokens";

// One piece of text in a stage. Each kind has its own type size so nothing is easily missed:
// statement = the story's key lines, large, words ink in as you scroll;
// scene = timestamped story beat; body = exposition.
export type StageStep =
    | { kind: "statement"; text: string; note?: ReactNode }
    | { kind: "scene"; time: string; place: string; content: ReactNode; note?: ReactNode }
    | { kind: "body"; content: ReactNode; note?: ReactNode };

type StageProps = {
    steps: StageStep[];
    // The pinned visual, given the active step index
    children: (active: number) => ReactNode;
    // Accessible description of the visual as a whole
    label?: string;
};

// The chapter's single pinned visual with the story scrolling past it (DESIGN.md §6.2).
// Desktop: text column left, visual pinned right. Mobile: visual pinned to the top half, text scrolls beneath on white.
export const Stage = ({ steps, children, label }: StageProps) => {
    const [active, setActive] = useState(0);

    return (
        <section className="not-prose relative w-screen ml-[calc(50%-50vw)] px-4 lg:px-12" aria-label={label}>
            <div className="mx-auto max-w-7xl flex flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
                <div className="sticky top-0 z-10 order-1 lg:order-2 h-[50vh] lg:h-screen bg-white flex items-center justify-center">
                    {children(active)}
                </div>
                <div className="order-2 lg:order-1 relative z-20 pb-[30vh]">
                    {steps.map((step, i) => (
                        <Step key={i} index={i} step={step} active={active === i} onEnter={setActive} />
                    ))}
                </div>
            </div>
        </section>
    );
};

type StepProps = {
    index: number;
    step: StageStep;
    active: boolean;
    onEnter: (i: number) => void;
};

const Step = ({ index, step, active, onEnter }: StepProps) => {
    const ref = useRef<HTMLDivElement>(null);
    // Active while the step crosses the middle band of the viewport
    const inView = useInView(ref, { margin: "-45% 0px -45% 0px" });
    useEffect(() => { if (inView) onEnter(index); }, [inView, index, onEnter]);

    return (
        <div ref={ref} className="min-h-[70vh] lg:min-h-[90vh] flex items-center">
            <motion.div
                className="w-full max-w-xl bg-white/90 py-4"
                animate={{ opacity: active ? 1 : 0.15 }}
                transition={{ duration: duration.fast, ease }}
            >
                {step.kind === "statement" && <Statement text={step.text} target={ref} />}
                {step.kind === "scene" && (
                    <div className="space-y-4">
                        <div className={labelClass}><span className="text-[#171717]">{step.time}</span> · {step.place}</div>
                        <div className="space-y-4 text-2xl lg:text-3xl leading-snug tracking-tight">{step.content}</div>
                    </div>
                )}
                {step.kind === "body" && <div className="space-y-4 text-xl lg:text-2xl leading-snug tracking-tight">{step.content}</div>}
                {step.note && <div className="mt-6">{step.note}</div>}
            </motion.div>
        </div>
    );
};

// Large line whose words ink in one by one as it scrolls up through the viewport
export const Statement = ({ text, target }: { text: string; target: React.RefObject<HTMLElement | null> }) => {
    const { scrollYProgress } = useScroll({ target, offset: ["start 0.85", "center 0.5"] });
    const words = text.split(" ");
    return (
        <p className="text-3xl lg:text-[2.75rem] leading-[1.12] tracking-tight" aria-label={text}>
            {words.map((w, i) => (
                <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>
            ))}
        </p>
    );
};

const Word = ({ progress, range, children }: { progress: MotionValue<number>; range: [number, number]; children: string }) => {
    const opacity = useTransform(progress, range, [0.15, 1]);
    return <motion.span aria-hidden style={{ opacity }} className="inline-block mr-[0.25em]">{children}</motion.span>;
};
