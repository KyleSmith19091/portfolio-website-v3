import { PointerEvent as ReactPointerEvent, RefObject, useCallback } from "react";
import { color } from "./tokens";

export type Domain = { x: [number, number]; y: [number, number] };

export type Scale = {
    // maths → svg
    x: (v: number) => number;
    y: (v: number) => number;
    // svg → maths
    invert: (px: number, py: number) => { x: number; y: number };
    // pixels per unit, for distance in screen space
    sx: number;
    sy: number;
    domain: Domain;
    width: number;
    height: number;
    pad: number;
};

export const makeScale = (domain: Domain, width: number, height: number, pad = 24): Scale => {
    const [x0, x1] = domain.x, [y0, y1] = domain.y;
    const sx = (width - 2 * pad) / (x1 - x0);
    const sy = (height - 2 * pad) / (y1 - y0);
    return {
        x: (v) => pad + (v - x0) * sx,
        y: (v) => height - pad - (v - y0) * sy,
        invert: (px, py) => ({ x: x0 + (px - pad) / sx, y: y0 + (height - pad - py) / sy }),
        sx, sy, domain, width, height, pad,
    };
};

type AxesProps = {
    scale: Scale;
    // Grid spacing in maths units
    step?: number;
    // Draw x/y axes through 0 (reals) or along the edges (finite fields)
    origin?: "zero" | "edge";
    labels?: { x?: string; y?: string };
    tickEvery?: number;
};

// Faint grid + muted axes in the house style
export const Axes = ({ scale: s, step = 1, origin = "zero", labels, tickEvery = 1 }: AxesProps) => {
    const [x0, x1] = s.domain.x, [y0, y1] = s.domain.y;
    const xs: number[] = [], ys: number[] = [];
    for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) xs.push(+v.toFixed(6));
    for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) ys.push(+v.toFixed(6));
    const ax = origin === "zero" ? s.y(0) : s.y(y0);
    const ay = origin === "zero" ? s.x(0) : s.x(x0);
    const tick = (v: number, i: number) => i % tickEvery === 0 && (origin === "edge" || v !== 0);

    return (
        <g fontSize="10" fill={color.muted} className="font-mono tabular-nums" style={{ pointerEvents: "none" }}>
            {xs.map((v) => <line key={`gx${v}`} x1={s.x(v)} x2={s.x(v)} y1={s.y(y0)} y2={s.y(y1)} stroke="#eceef0" strokeWidth={1} />)}
            {ys.map((v) => <line key={`gy${v}`} y1={s.y(v)} y2={s.y(v)} x1={s.x(x0)} x2={s.x(x1)} stroke="#eceef0" strokeWidth={1} />)}
            <line x1={s.x(x0)} x2={s.x(x1)} y1={ax} y2={ax} stroke={color.faint} strokeWidth={1.25} />
            <line y1={s.y(y0)} y2={s.y(y1)} x1={ay} x2={ay} stroke={color.faint} strokeWidth={1.25} />
            {xs.map((v, i) => tick(v, i) && <text key={`tx${v}`} x={s.x(v)} y={ax + 14} textAnchor="middle">{v}</text>)}
            {ys.map((v, i) => tick(v, i) && <text key={`ty${v}`} x={ay - 6} y={s.y(v) + 3} textAnchor="end">{v}</text>)}
            {labels?.x && <text x={s.x(x1)} y={ax - 6} textAnchor="end" letterSpacing="1.5">{labels.x}</text>}
            {labels?.y && <text x={ay + 6} y={s.y(y1) + 10} letterSpacing="1.5">{labels.y}</text>}
        </g>
    );
};

// Polyline in maths coordinates
export const toPath = (s: Scale, pts: { x: number; y: number }[], close = false) =>
    pts.map((p, i) => `${i ? "L" : "M"}${s.x(p.x).toFixed(2)} ${s.y(p.y).toFixed(2)}`).join(" ") + (close ? " Z" : "");

// Converts a pointer event to maths coordinates, accounting for the SVG's CSS scaling
export const useSvgPointer = (ref: RefObject<SVGSVGElement | null>, s: Scale) =>
    useCallback((e: ReactPointerEvent) => {
        const svg = ref.current;
        const m = svg?.getScreenCTM();
        if (!svg || !m) return null;
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        return s.invert(pt.x, pt.y);
    }, [ref, s]);
