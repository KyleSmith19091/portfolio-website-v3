import { motion } from "framer-motion";
import { PropsWithChildren } from "react";
import { duration, ease, labelClass } from "./tokens";

type SceneProps = PropsWithChildren<{
    time: string;
    place: string;
}>;

// A story beat. Visually distinct from exposition by its timestamp slug and larger present-tense text (no rules).
export const Scene = ({ time, place, children }: SceneProps) => (
    <motion.section
        className="not-prose relative my-12 lg:my-16"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: duration.base, ease }}
    >
        <div className={`${labelClass} mb-3 flex gap-3`}>
            <span className="tabular-nums text-[#171717]">{time}</span>
            <span>·</span>
            <span>{place}</span>
        </div>
        <div className="space-y-4 text-xl lg:text-2xl leading-snug tracking-tight">{children}</div>
    </motion.section>
);

// Vertical breathing room between story beats. Generous on purpose: one idea per screen.
export const Beat = ({ children }: PropsWithChildren) => <div className="my-[18vh] lg:my-[24vh] first:mt-[12vh]">{children}</div>;
