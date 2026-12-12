import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import TeX from "../../math";
import { Axes, makeScale } from "../plot";
import { Control, Figure, Slider } from "../figure";
import { color, duration, ease, labelClass } from "../tokens";
import { bestGenerator, fAddSteps, fLine, fPoints, mod, multiples } from "@/lib/crypto-math/curve-field";

const W = 560, H = 560;
type Pt = { x: number; y: number };
const same = (a: Pt | null, b: Pt | null) => !!a && !!b && a.x === b.x && a.y === b.y;

// The wrapped "line" in F_p drawn as segments: slope λ taken as its smallest representative, wrapping top↔bottom.
const wrappedSegments = (p: number, lambda: number, P: Pt) => {
    const m = lambda > p / 2 ? lambda - p : lambda;
    const segs: Pt[][] = [];
    let cur: Pt[] = [];
    const steps = Math.max(200, Math.abs(m) * p * 4);
    let prev: number | null = null;
    for (let i = 0; i <= steps; i++) {
        const x = ((p - 1) * i) / steps;
        const y = mod(m * (x - P.x) + P.y, p);
        if (prev !== null && Math.abs(y - prev) > p / 2) {
            segs.push(cur);
            cur = [];
        }
        cur.push({ x, y });
        prev = y;
    }
    segs.push(cur);
    return segs.filter((s) => s.length > 1);
};

// y² ≡ x³ + 2x + 2 (mod p): point addition with wrap-around, and hopping G → 2G → 3G
export const FieldCurve = () => {
    const [p, setP] = useState<17 | 97>(17);
    const c = useMemo(() => ({ a: 2, b: 2, p }), [p]);
    const pts = useMemo(() => fPoints(c), [c]);
    const { G, order } = useMemo(() => bestGenerator(c), [c]);
    const mult = useMemo(() => multiples(c, G), [c, G]);

    const [mode, setMode] = useState<"add" | "hop">("add");
    const [A, setA] = useState<Pt | null>(null);
    const [B, setB] = useState<Pt | null>(null);
    const [picking, setPicking] = useState<"P" | "Q">("P");
    const [n, setN] = useState(1);
    const [playing, setPlaying] = useState(false);

    // Reset selections when the field changes
    useEffect(() => { setA(G); setB(mult[1] ?? G); setN(1); setPicking("P"); }, [G, mult]);

    useEffect(() => {
        if (!playing) return;
        const id = setInterval(() => setN((k) => {
            if (k >= mult.length) { setPlaying(false); return k; }
            return k + 1;
        }), p === 17 ? 450 : 120);
        return () => clearInterval(id);
    }, [playing, mult.length, p]);

    const s = makeScale({ x: [-0.5, p - 0.5], y: [-0.5, p - 0.5] }, W, H, 28);
    const r = p === 17 ? 6 : 3.2;
    const step = A && B ? fAddSteps(c, A, B) : null;
    const hasLine = step && (step.kind === "chord" || step.kind === "tangent");

    const pick = (pt: Pt) => {
        if (mode !== "add") return;
        if (picking === "P") { setA(pt); setPicking("Q"); } else { setB(pt); setPicking("P"); }
    };

    const hops = mult.slice(0, n);
    const current = hops[hops.length - 1];

    return (
        <Figure
            n="7.2"
            title="The same curve over a finite field"
            width="wide"
            controls={
                <>
                    <Control active={p === 17} onClick={() => setP(17)}>p = 17</Control>
                    <Control active={p === 97} onClick={() => setP(97)}>p = 97</Control>
                    <span className="w-3" />
                    <Control active={mode === "add"} onClick={() => setMode("add")}>Add</Control>
                    <Control active={mode === "hop"} onClick={() => setMode("hop")}>Hop</Control>
                </>
            }
            caption={mode === "add"
                ? "Click two dots to choose P and Q. Over F_p a “line” is just p dots; drawn continuously it wraps off the top and re-enters at the bottom. It still passes through exactly one more curve point, −R. Reflection is now y → p − y, a mirror about the middle of the grid."
                : "Repeatedly adding G to itself visits every point in an order that looks random. Going forwards is easy: one addition per hop. Given only where you landed, finding how many hops it took means retracing them one by one."}
        >
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10 items-start">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[560px] select-none" role="img"
                    aria-label={`All ${pts.length} points of y squared equals x cubed plus 2x plus 2 modulo ${p}.`}>
                    <defs>
                        <marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                            <path d="M0 1 L9 5 L0 9" fill="none" stroke={color.ink} strokeWidth="1.5" />
                        </marker>
                    </defs>
                    <Axes scale={s} step={p === 17 ? 1 : 8} origin="edge" tickEvery={p === 17 ? 4 : 2} />

                    {/* Mirror line y = p/2 */}
                    {mode === "add" && (
                        <line x1={s.x(-0.5)} x2={s.x(p - 0.5)} y1={s.y(p / 2)} y2={s.y(p / 2)} stroke={color.faint} strokeDasharray="2 5" />
                    )}

                    {/* Wrapped line */}
                    {mode === "add" && hasLine && A && (
                        <g>
                            {p <= 31 && wrappedSegments(p, step.lambda, A).map((seg, i) => (
                                <line key={i} x1={s.x(seg[0].x)} y1={s.y(seg[0].y)} x2={s.x(seg[seg.length - 1].x)} y2={s.y(seg[seg.length - 1].y)} stroke={color.faint} strokeWidth={1.25} />
                            ))}
                            {fLine(p, step.lambda, A).map((q) => (
                                <circle key={q.x} cx={s.x(q.x)} cy={s.y(q.y)} r={1.8} fill={color.muted} />
                            ))}
                        </g>
                    )}

                    {/* Hop trail */}
                    {mode === "hop" && hops.map((h, i) => i > 0 && (
                        <motion.line
                            key={`${p}-${i}`}
                            x1={s.x(hops[i - 1].x)} y1={s.y(hops[i - 1].y)} x2={s.x(h.x)} y2={s.y(h.y)}
                            stroke={color.ink} strokeWidth={1.25}
                            markerEnd={i >= hops.length - 3 ? "url(#fc-arrow)" : undefined}
                            initial={{ pathLength: 0 }} animate={{ pathLength: 1, opacity: i >= hops.length - 3 ? 1 : 0.12 }}
                            transition={{ duration: duration.fast, ease }}
                        />
                    ))}

                    {/* Curve points */}
                    {pts.map((q) => {
                        const isP = mode === "add" && same(q, A), isQ = mode === "add" && same(q, B);
                        const isR = mode === "add" && hasLine && same(q, step.result);
                        const isT = mode === "add" && hasLine && same(q, step.third);
                        const isCur = mode === "hop" && same(q, current);
                        return (
                            <g key={`${q.x},${q.y}`} onClick={() => pick(q)} className="cursor-none">
                                <circle cx={s.x(q.x)} cy={s.y(q.y)} r={r + 6} fill="transparent" />
                                <circle
                                    cx={s.x(q.x)} cy={s.y(q.y)}
                                    r={isP || isQ || isR || isCur ? r + 2.5 : r}
                                    fill={isT ? color.paper : color.ink}
                                    stroke={color.ink} strokeWidth={isT ? 1.75 : 0}
                                    opacity={isP || isQ || isR || isT || isCur ? 1 : mode === "hop" ? 0.35 : 0.55}
                                />
                            </g>
                        );
                    })}

                    {/* Reflection −R → R */}
                    {mode === "add" && hasLine && (
                        <line x1={s.x(step.third.x)} x2={s.x(step.result.x)} y1={s.y(step.third.y)} y2={s.y(step.result.y)} stroke={color.ink} strokeDasharray="4 4" style={{ pointerEvents: "none" }} />
                    )}

                    {/* Labels last so they sit on top */}
                    {mode === "add" && A && <Label s={s} q={A} text="P" />}
                    {mode === "add" && B && <Label s={s} q={B} text={same(A, B) ? "P = Q" : "Q"} dy={same(A, B) ? 0 : 0} />}
                    {mode === "add" && hasLine && <Label s={s} q={step.third} text="−R" />}
                    {mode === "add" && hasLine && <Label s={s} q={step.result} text="R = P + Q" />}
                    {mode === "hop" && hops.length > 0 && <Label s={s} q={hops[0]} text="G" />}
                    {mode === "hop" && current && n > 1 && <Label s={s} q={current} text={`${n}G`} />}
                </svg>

                <div className="space-y-6">
                    <div className="space-y-2">
                        <div className={labelClass}>Curve</div>
                        <div className="text-lg"><TeX>{String.raw`y^2 \equiv x^3 + 2x + 2 \pmod{${p}}`}</TeX></div>
                        <p className="text-sm text-[#70747d]">{pts.length} points + O = {pts.length + 1} elements. G = ({G.x}, {G.y}) has order {order}.</p>
                    </div>

                    {mode === "add" ? (
                        <div className="space-y-3">
                            <div className={labelClass}>Next click sets {picking}</div>
                            {step?.kind === "vertical" && <TeX>{String.raw`P + Q = \mathcal{O}`}</TeX>}
                            {hasLine && A && B && (
                                <div className="space-y-2 text-[15px] overflow-x-auto">
                                    {step.kind === "tangent"
                                        ? <TeX>{String.raw`\lambda \equiv (3x_P^2 + a)\,(2y_P)^{-1} \equiv ${step.lambda}`}</TeX>
                                        : <TeX>{String.raw`\lambda \equiv (${B.y} - ${A.y})\,(${B.x} - ${A.x})^{-1} \equiv ${step.lambda}`}</TeX>}
                                    <div><TeX>{String.raw`x_R \equiv \lambda^2 - x_P - x_Q \equiv ${step.result.x}`}</TeX></div>
                                    <div><TeX>{String.raw`y_R \equiv \lambda(x_P - x_R) - y_P \equiv ${step.result.y}`}</TeX></div>
                                    <p className="text-xs text-[#70747d] pt-1">Same formulas as the real curve. Division becomes multiplication by a modular inverse.</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <Slider label="n" value={n} min={1} max={mult.length} onChange={(v) => { setPlaying(false); setN(v); }} />
                            <div className="flex gap-2">
                                <Control onClick={() => { if (n >= mult.length) setN(1); setPlaying((v) => !v); }} active={playing}>{playing ? "Pause" : "Play"}</Control>
                                <Control onClick={() => { setPlaying(false); setN(1); }}>Reset</Control>
                            </div>
                            <div className="font-mono text-sm tabular-nums">
                                {n}G = {current ? `(${current.x}, ${current.y})` : "O"}
                            </div>
                            <p className="text-xs text-[#70747d]">
                                On Curve25519 (p = 2²⁵⁵ − 19) the base point generates about 2²⁵² points. Retracing the hops one at a time would outlast the universe many times over.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </Figure>
    );
};

const Label = ({ s, q, text, dy = 0 }: { s: ReturnType<typeof makeScale>; q: Pt; text: string; dy?: number }) => (
    <text x={s.x(q.x) + 10} y={s.y(q.y) - 9 + dy} fontSize="12" fontWeight={600} fill={color.ink} stroke={color.paper} strokeWidth={4} paintOrder="stroke" style={{ pointerEvents: "none" }}>
        {text}
    </text>
);
