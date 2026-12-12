import { motion } from "framer-motion";
import { PropsWithChildren, ReactNode } from "react";
import Magnetic from "../magnetic";
import { duration, ease, labelClass } from "./tokens";

type FigureProps = PropsWithChildren<{
    // e.g. "4.2"
    n: string;
    title?: string;
    caption?: ReactNode;
    // Controls rendered in the header row
    controls?: ReactNode;
    // prose = column width, wide = breaks out like the leansql figures, bleed = full width
    width?: "prose" | "wide" | "bleed";
}>;

const widths = {
    prose: "",
    wide: "lg:-mx-12 xl:-mx-32",
    bleed: "w-screen relative left-1/2 -translate-x-1/2 px-4 lg:px-12",
};

export const Figure = ({ n, title, caption, controls, width = "prose", children }: FigureProps) => (
    <motion.figure
        className={`not-prose my-14 ${widths[width]}`}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: duration.base, ease }}
    >
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div className="flex items-baseline gap-3">
                <span className={`${labelClass} tabular-nums`}>Fig {n}</span>
                {title && <span className="text-sm lg:text-base">{title}</span>}
            </div>
            {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}
        </div>
        {children}
        {caption && <figcaption className="mt-5 max-w-2xl text-sm text-[#70747d] leading-relaxed">{caption}</figcaption>}
    </motion.figure>
);

type ControlProps = PropsWithChildren<{
    onClick?: () => void;
    active?: boolean;
    disabled?: boolean;
    tone?: "ink" | "red";
}>;

// Button for figure controls: outlined, inverts on hover / when active
export const Control = ({ onClick, active, disabled, tone = "ink", children }: ControlProps) => {
    const ink = tone === "red" ? "#d7261e" : "#171717";
    return (
        <Magnetic>
            <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                className="px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] border-[1.5px] transition-colors duration-300 cursor-none disabled:opacity-30"
                style={{
                    borderColor: ink,
                    background: active ? ink : "transparent",
                    color: active ? "#ffffff" : ink,
                }}
                onMouseEnter={(e) => { if (!disabled && !active) { e.currentTarget.style.background = ink; e.currentTarget.style.color = "#fff"; } }}
                onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = ink; } }}
            >
                {children}
            </button>
        </Magnetic>
    );
};

type SliderProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (v: number) => void;
    format?: (v: number) => string;
};

export const Slider = ({ label, value, min, max, step = 1, onChange, format }: SliderProps) => (
    <label className="flex items-center gap-3 min-w-[14rem]">
        <span className={labelClass}>{label}</span>
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="flex-1 accent-[#171717] cursor-none"
        />
        <span className="font-mono text-sm tabular-nums w-[5ch] text-right">{format ? format(value) : value}</span>
    </label>
);
