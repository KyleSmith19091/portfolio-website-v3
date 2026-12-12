import { motion } from "framer-motion";
import { PropsWithChildren } from "react";
import { RoleGlyph } from "./glyph";
import { color, duration, ease } from "./tokens";

type MarginNoteProps = PropsWithChildren<{
    label?: string;
    tone?: "ink" | "red";
}>;

// A sidenote that doesn't interrupt reading. On xl it hangs in the right gutter, aligned with the
// paragraph that follows it; below xl it sits inline as a small note with a hairline.
export const MarginNote = ({ label, tone = "ink", children }: MarginNoteProps) => {
    const ink = tone === "red" ? color.red : color.muted;
    return (
        <aside className="not-prose xl:relative xl:h-0">
            <motion.div
                className="my-6 xl:my-0 pl-3 xl:pl-0 border-l xl:border-l-0 xl:absolute xl:left-full xl:ml-10 xl:w-48 xl:top-1 text-sm leading-snug"
                style={{ borderColor: ink, color: ink }}
                initial={{ opacity: 0, x: 8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: duration.base, ease }}
            >
                {label && <div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em]">{tone === "red" && <RoleGlyph role="varga" size={10} />}{label}</div>}
                {children}
            </motion.div>
        </aside>
    );
};

// Marks the moment Varga gains a new capability. The only "chapter marker" the reader sees.
export const VargaNote = ({ children }: PropsWithChildren) => (
    <MarginNote label="Varga can now" tone="red">{children}</MarginNote>
);

// Varga's escalation inside a Stage step, where there is no gutter: a small red line under the text
export const VargaLine = ({ children }: PropsWithChildren) => (
    <div className="flex items-start gap-2 text-sm leading-snug" style={{ color: color.red }}>
        <span className="mt-[3px]"><RoleGlyph role="varga" size={11} /></span>
        <span><span className="uppercase tracking-[0.2em] text-[10px] mr-2">Varga can now</span>{children}</span>
    </div>
);
