import { motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import TeX from "../../math";
import { Axes, makeScale, toPath, useSvgPointer } from "../plot";
import { Control, Figure, Slider } from "../figure";
import { color, duration, ease, labelClass } from "../tokens";
import { addSteps, isSingular, rhs, sampleCurve, snapToCurve } from "@/lib/crypto-math/curve-real";

const W = 560, H = 560;
const domain = { x: [-2.5, 3.5] as [number, number], y: [-3, 3] as [number, number] };
const s = makeScale(domain, W, H, 20);

type Pt = { x: number; y: number };
// Spread out so the chord, −R and R are all clearly separated
const START = { P: { x: -1, y: 1 }, Q: { x: 1.5, y: 1 } };
// Which part of the construction the reader is looking at; shared by the equations and the figure
type Focus = "chord" | "third" | "reflect" | null;

const f = (v: number) => (Math.abs(v) < 0.005 ? "0.00" : v.toFixed(2));

// Drag P and Q along y² = x³ + ax + b; every number in the equations is live and linked to the drawing
export const CurveWorkbench = () => {
    const [a, setA] = useState(-1);
    const [b, setB] = useState(1);
    const c = { a, b };
    const [P0, setP] = useState<Pt>(START.P);
    const [Q0, setQ] = useState<Pt>(START.Q);
    const [drag, setDrag] = useState<"P" | "Q" | null>(null);
    const [focus, setFocus] = useState<Focus>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const toMaths = useSvgPointer(svgRef, s);

    const pieces = useMemo(() => sampleCurve(c, domain.x[0], domain.x[1], 400), [a, b]);
    const singular = isSingular(c);

    // Points keep their x and branch when the curve changes; if that x leaves the curve, snap to the nearest point
    const place = (p: Pt): Pt => {
        const r = rhs(c, p.x);
        if (r >= 0) return { x: p.x, y: (p.y >= 0 ? 1 : -1) * Math.sqrt(r) };
        return snapToCurve(pieces, c, p.x, p.y, s.sx, s.sy) ?? p;
    };
    const P = place(P0), Q = place(Q0);
    const step = addSteps(c, P, Q);

    const onMove = (e: React.PointerEvent) => {
        if (!drag) return;
        const m = toMaths(e);
        if (!m) return;
        const snapped = snapToCurve(pieces, c, m.x, m.y, s.sx, s.sy);
        if (snapped) (drag === "P" ? setP : setQ)(snapped);
    };

    const dim = (group: Exclude<Focus, null>) => (focus === null || focus === group ? 1 : 0.15);

    // Chord / tangent across the whole plot
    const line = step.kind === "chord" || step.kind === "tangent"
        ? { x1: domain.x[0], y1: P.y + step.lambda * (domain.x[0] - P.x), x2: domain.x[1], y2: P.y + step.lambda * (domain.x[1] - P.x) }
        : null;
    const R = step.kind === "chord" || step.kind === "tangent" ? step.result : null;
    const minusR = step.kind === "chord" || step.kind === "tangent" ? step.third : null;
    const inView = (p: Pt | null) => !!p && p.x >= domain.x[0] && p.x <= domain.x[1] && p.y >= domain.y[0] && p.y <= domain.y[1];

    return (
        <Figure
            n="7.1"
            title="Adding points on a curve"
            width="wide"
            controls={
                <>
                    <Control onClick={() => { setP(START.P); setQ(START.Q); setA(-1); setB(1); }}>Reset</Control>
                    <Control onClick={() => setQ(P)}>Q → P (tangent)</Control>
                    <Control onClick={() => setQ({ x: P.x, y: -P.y })}>Q → −P (vertical)</Control>
                </>
            }
            caption="Drag P and Q along the curve. The line through them always meets the curve exactly once more, at −R; reflecting across the x-axis gives R = P + Q. Hover an equation to see which part of the drawing it computes."
        >
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10 items-start">
                <svg
                    ref={svgRef}
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full max-w-[560px] select-none touch-none"
                    onPointerMove={onMove}
                    onPointerUp={() => setDrag(null)}
                    onPointerLeave={() => setDrag(null)}
                    role="img"
                    aria-label={`Elliptic curve y squared equals x cubed ${a >= 0 ? "plus" : "minus"} ${Math.abs(a)} x ${b >= 0 ? "plus" : "minus"} ${Math.abs(b)}, with points P, Q and their sum.`}
                >
                    <defs>
                        <clipPath id="cw-clip"><rect x={s.pad} y={s.pad} width={W - 2 * s.pad} height={H - 2 * s.pad} /></clipPath>
                    </defs>
                    <Axes scale={s} step={1} labels={{ x: "x", y: "y" }} />

                    <g clipPath="url(#cw-clip)">
                        {pieces.map((pc, i) => (
                            <path key={i} d={toPath(s, pc)} fill="none" stroke={singular ? color.red : color.ink} strokeWidth={2} />
                        ))}

                        {/* Chord or tangent */}
                        {line && (
                            <motion.line
                                x1={s.x(line.x1)} y1={s.y(line.y1)} x2={s.x(line.x2)} y2={s.y(line.y2)}
                                stroke={color.ink} strokeWidth={1.25}
                                animate={{ opacity: dim("chord") }} transition={{ duration: duration.fast, ease }}
                            />
                        )}
                        {step.kind === "vertical" && (
                            <line x1={s.x(P.x)} x2={s.x(P.x)} y1={s.y(domain.y[0])} y2={s.y(domain.y[1])} stroke={color.ink} strokeWidth={1.25} />
                        )}

                        {/* x_R guide on the axis */}
                        {minusR && (
                            <motion.g animate={{ opacity: focus === "third" ? 1 : 0 }} transition={{ duration: duration.fast, ease }}>
                                <line x1={s.x(minusR.x)} x2={s.x(minusR.x)} y1={s.y(0)} y2={s.y(minusR.y)} stroke={color.muted} strokeDasharray="2 4" />
                                <text x={s.x(minusR.x)} y={s.y(0) + 26} textAnchor="middle" fontSize="11" fill={color.ink} fontStyle="italic">x<tspan dy="4" fontSize="9">R</tspan></text>
                            </motion.g>
                        )}

                        {/* Reflection −R → R */}
                        {minusR && R && (
                            <motion.line
                                x1={s.x(minusR.x)} x2={s.x(R.x)} y1={s.y(minusR.y)} y2={s.y(R.y)}
                                stroke={color.ink} strokeWidth={1.25} strokeDasharray="4 4"
                                animate={{ opacity: dim("reflect") }} transition={{ duration: duration.fast, ease }}
                            />
                        )}

                        {minusR && (
                            <motion.g animate={{ opacity: focus === "reflect" ? 0.5 : dim("third") }}>
                                <circle cx={s.x(minusR.x)} cy={s.y(minusR.y)} r={6} fill={color.paper} stroke={color.ink} strokeWidth={1.75} />
                                <PointLabel x={s.x(minusR.x)} y={s.y(minusR.y)} text="−R" />
                            </motion.g>
                        )}
                        {R && (
                            <motion.g animate={{ opacity: focus === "third" ? 0.15 : dim("reflect") }}>
                                <circle cx={s.x(R.x)} cy={s.y(R.y)} r={8} fill={color.ink} />
                                <PointLabel x={s.x(R.x)} y={s.y(R.y)} text="R = P + Q" bold />
                            </motion.g>
                        )}
                    </g>

                    {/* Point at infinity */}
                    {step.kind === "vertical" && (
                        <g>
                            <path d={`M${s.x(P.x)} ${s.pad + 2} l-6 10 h12 z`} fill={color.ink} />
                            <text x={s.x(P.x) + 12} y={s.pad + 14} fontSize="12" fill={color.ink}>P + Q = O (point at infinity)</text>
                        </g>
                    )}

                    {/* Draggable handles */}
                    {([["P", P, setP], ["Q", Q, setQ]] as const).map(([name, pt]) => (
                        <g
                            key={name}
                            onPointerDown={(e) => { (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId); setDrag(name); }}
                            className="cursor-none"
                        >
                            <circle cx={s.x(pt.x)} cy={s.y(pt.y)} r={20} fill="transparent" />
                            <circle cx={s.x(pt.x)} cy={s.y(pt.y)} r={drag === name ? 8 : 6.5} fill={color.ink} stroke={color.paper} strokeWidth={2} />
                            <PointLabel x={s.x(pt.x)} y={s.y(pt.y)} text={name} bold />
                        </g>
                    ))}
                </svg>

                <div className="space-y-6">
                    <div className="space-y-3">
                        <div className={labelClass}>Curve</div>
                        <div className="text-lg"><TeX>{`y^2 = x^3 ${a < 0 ? "-" : "+"} ${Math.abs(a).toFixed(1)}x ${b < 0 ? "-" : "+"} ${Math.abs(b).toFixed(1)}`}</TeX></div>
                        <Slider label="a" value={a} min={-3} max={2} step={0.1} onChange={setA} format={(v) => v.toFixed(1)} />
                        <Slider label="b" value={b} min={-2} max={3} step={0.1} onChange={setB} format={(v) => v.toFixed(1)} />
                        {singular && <p className="text-sm" style={{ color: color.red }}>4a³ + 27b² = 0: this curve is singular and points no longer form a group.</p>}
                    </div>

                    <div className="space-y-1" onMouseLeave={() => setFocus(null)}>
                        <div className={`${labelClass} mb-2`}>Live derivation · hover a line</div>
                        {step.kind === "vertical" ? (
                            <Row active>
                                <TeX>{String.raw`x_Q = x_P,\; y_Q = -y_P \;\Rightarrow\; P + Q = \mathcal{O}`}</TeX>
                            </Row>
                        ) : step.kind === "identity" ? null : (
                            <>
                                <Row active={focus === "chord"} onHover={() => setFocus("chord")} note={step.kind === "tangent" ? "P = Q: use the tangent's slope" : "slope of the line through P and Q"}>
                                    {step.kind === "tangent"
                                        ? <TeX>{String.raw`\lambda = \frac{3x_P^2 + a}{2y_P} = ${f(step.lambda)}`}</TeX>
                                        : <TeX>{String.raw`\lambda = \frac{y_Q - y_P}{x_Q - x_P} = \frac{${f(Q.y - P.y)}}{${f(Q.x - P.x)}} = ${f(step.lambda)}`}</TeX>}
                                </Row>
                                <Row active={focus === "third"} onHover={() => setFocus("third")} note="where the line meets the curve a third time">
                                    <TeX>{String.raw`x_R = \lambda^2 - x_P - x_Q = ${f(step.result.x)}`}</TeX>
                                </Row>
                                <Row active={focus === "reflect"} onHover={() => setFocus("reflect")} note="flip the third point across the x-axis">
                                    <TeX>{String.raw`y_R = \lambda(x_P - x_R) - y_P = ${f(step.result.y)}`}</TeX>
                                </Row>
                            </>
                        )}
                    </div>

                    <dl className="grid grid-cols-[3rem_1fr] gap-y-1 font-mono text-sm tabular-nums">
                        <dt className="text-[#70747d]">P</dt><dd>({f(P.x)}, {f(P.y)})</dd>
                        <dt className="text-[#70747d]">Q</dt><dd>({f(Q.x)}, {f(Q.y)})</dd>
                        <dt className="text-[#70747d]">P+Q</dt>
                        <dd>{R ? `(${f(R.x)}, ${f(R.y)})${inView(R) ? "" : "  off plot"}` : "O"}</dd>
                    </dl>
                </div>
            </div>
        </Figure>
    );
};

const PointLabel = ({ x, y, text, bold }: { x: number; y: number; text: string; bold?: boolean }) => (
    <text x={x + 12} y={y - 10} fontSize="13" fill={color.ink} fontWeight={bold ? 600 : 400} stroke={color.paper} strokeWidth={4} paintOrder="stroke" style={{ pointerEvents: "none" }}>
        {text}
    </text>
);

const Row = ({ active, onHover, note, children }: { active?: boolean; onHover?: () => void; note?: string; children: React.ReactNode }) => (
    <div onMouseEnter={onHover} className="relative pl-4 py-2 overflow-x-auto">
        <motion.span
            aria-hidden
            className="absolute left-0 top-2 bottom-2 w-[2px] bg-[#171717] origin-top"
            animate={{ scaleY: active ? 1 : 0, opacity: active ? 1 : 0 }}
            transition={{ duration: duration.fast, ease }}
        />
        <div className="text-[15px]">{children}</div>
        {note && <div className="text-xs text-[#70747d] mt-1">{note}</div>}
    </div>
);
