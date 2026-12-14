import { motion } from "framer-motion";
import { ReactNode, useId, useMemo } from "react";
import { Axes, Domain, Scale, makeScale, toPath } from "../plot";
import { color, duration, ease } from "../tokens";
import { Curve, sampleCurve } from "@/lib/crypto-math/curve-real";

type CurvePlotProps = {
    curve: Curve;
    domain: Domain;
    width?: number;
    height?: number;
    label: string;
    className?: string;
    // Overlays (lines, points), drawn in maths coordinates via the scale; clipped to the plot
    children?: (s: Scale) => ReactNode;
};

// y² = x³ + ax + b on a grid in the house style. Draws only what curve-real.ts samples.
export const CurvePlot = ({ curve, domain, width = 420, height = 420, label, className, children }: CurvePlotProps) => {
    const s = useMemo(() => makeScale(domain, width, height), [domain, width, height]);
    const pieces = useMemo(() => sampleCurve(curve, domain.x[0], domain.x[1], 260), [curve, domain]);
    const clip = useId();
    return (
        <svg viewBox={`0 0 ${width} ${height}`} className={className ?? "w-full max-w-md"} role="img" aria-label={label}>
            <defs>
                <clipPath id={clip}>
                    <rect x={s.pad} y={s.pad} width={width - 2 * s.pad} height={height - 2 * s.pad} />
                </clipPath>
            </defs>
            <Axes scale={s} step={1} tickEvery={domain.y[1] - domain.y[0] > 14 ? 4 : 1} />
            <g clipPath={`url(#${clip})`}>
                {pieces.map((p, i) => <path key={i} d={toPath(s, p)} fill="none" stroke={color.ink} strokeWidth={1.75} />)}
                {children?.(s)}
            </g>
        </svg>
    );
};

// A straight line through (x, y) with slope m, drawn across the whole plot
export const PlotLine = ({ s, x, y, m, tone = color.muted, delay = 0 }: { s: Scale; x: number; y: number; m: number; tone?: string; delay?: number }) => {
    const [x0, x1] = s.domain.x;
    const at = (v: number) => y + m * (v - x);
    return (
        <motion.line
            x1={s.x(x0)} y1={s.y(at(x0))} x2={s.x(x1)} y2={s.y(at(x1))}
            stroke={tone} strokeWidth={1.25}
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: duration.base, ease, delay }}
        />
    );
};

type DotProps = {
    s: Scale;
    x: number;
    y: number;
    label?: string;
    // ink = a given point, result = the answer (red), ghost = the third point before flipping, faint = history
    tone?: "ink" | "result" | "ghost" | "faint";
    delay?: number;
    // Which side of the dot the label goes
    side?: "left" | "right";
};

export const Dot = ({ s, x, y, label, tone = "ink", delay = 0, side = "right" }: DotProps) => {
    const fill = tone === "result" ? color.red : tone === "ink" ? color.ink : color.paper;
    const stroke = tone === "result" ? color.red : tone === "faint" ? color.faint : color.ink;
    const text = tone === "result" ? color.red : tone === "faint" ? color.muted : color.ink;
    return (
        <motion.g initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: duration.fast, ease, delay }} style={{ transformOrigin: `${s.x(x)}px ${s.y(y)}px` }}>
            <circle cx={s.x(x)} cy={s.y(y)} r={tone === "faint" ? 3.5 : 5} fill={fill} stroke={stroke} strokeWidth={1.5} />
            {label && (
                <text x={s.x(x) + (side === "right" ? 9 : -9)} y={s.y(y) - 8} textAnchor={side === "right" ? "start" : "end"} fontSize={12} fill={text} className="font-mono">
                    {label}
                </text>
            )}
        </motion.g>
    );
};

// Dashed vertical: flipping a point over the x-axis
export const Flip = ({ s, x, y, delay = 0 }: { s: Scale; x: number; y: number; delay?: number }) => (
    <motion.line
        x1={s.x(x)} y1={s.y(y)} x2={s.x(x)} y2={s.y(-y)}
        stroke={color.red} strokeWidth={1.25} strokeDasharray="4 3"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: duration.base, ease, delay }}
    />
);
