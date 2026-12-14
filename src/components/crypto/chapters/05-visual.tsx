import { AnimatePresence, motion } from "framer-motion";
import { ReactNode, useMemo } from "react";
import TeX from "../../math";
import { CurvePlot, Dot, Flip, PlotLine } from "../figures/curve-plot";
import { RoleGlyph } from "../glyph";
import { KeyChip } from "../key-chip";
import { Axes, makeScale } from "../plot";
import { color, duration, ease, labelClass } from "../tokens";
import { hex } from "@/lib/crypto-math/plan-line";
import { BASE, CHECK, CHORD, CURVE, WRAP_P, chord, exchange, multiples, tangent, wrapped } from "@/lib/crypto-math/x25519-demo";

// Step indices for chapter 05's four stages (kept in one place so text and visuals stay in sync)
export const EXCHANGE = { secrets: 0, combine: 1, oneWay: 2, recipe: 3 } as const;
export const CURVE_STEP = { equation: 0, check: 1, mirror: 2 } as const;
export const ADD = { line: 0, third: 1, flip: 2, tangent: 3, hops: 4 } as const;
export const REAL = { fast: 0, wrap: 1, meet: 2, handoff: 3 } as const;

const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: duration.base, ease } };
const toHex = (b: Uint8Array) => Array.from(b, hex).join("");

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="w-full max-w-3xl flex flex-col items-center">
        <div className={`${labelClass} mb-4 lg:mb-8 text-center h-4`}>
            <AnimatePresence mode="wait">
                <motion.span key={title} className="inline-block" {...enter}>{title}</motion.span>
            </AnimatePresence>
        </div>
        {children}
    </div>
);

const Below = ({ children, k }: { children: ReactNode; k: string | number }) => (
    <div className="mt-2 lg:mt-4 min-h-[2.5rem] text-sm lg:text-xl text-center">
        <AnimatePresence mode="wait">
            <motion.div key={k} {...enter}>{children}</motion.div>
        </AnimatePresence>
    </div>
);

// ---- Stage 1: the exchange ----

const Person = ({ role, name }: { role: "architect" | "insider"; name: string }) => (
    <span className="flex flex-col items-center gap-1">
        <RoleGlyph role={role} size={24} />
        <span className="text-[10px] lg:text-xs uppercase tracking-[0.15em]">{name}</span>
    </span>
);

export const ExchangeVisual = ({ step }: { step: number }) => {
    const e = useMemo(() => exchange(), []);
    const titles = ["Secrets stay home · public numbers cross", "Same result on both sides", "Easy one way · hard the other", "X25519, step by step"];
    return (
        <Frame title={titles[step] ?? ""}>
            <AnimatePresence mode="wait">
                {step <= EXCHANGE.combine && (
                    <motion.div key="protocol" {...enter} className="w-full max-w-xl grid grid-cols-[1fr_auto_1fr] items-center gap-y-4 lg:gap-y-6 gap-x-2">
                        <Person role="architect" name="Architect" />
                        <span />
                        <Person role="insider" name="Insider" />

                        <div className="flex justify-center"><KeyChip kind="private" role="architect" label="Secret a" hex={toHex(e.a)} /></div>
                        <span />
                        <div className="flex justify-center"><KeyChip kind="private" role="insider" label="Secret b" hex={toHex(e.b)} /></div>

                        <div className="col-span-3 flex flex-col items-center gap-1.5">
                            <div className="flex w-full items-center gap-2 text-xs">
                                <KeyChip kind="public" role="architect" label="Public A" hex={toHex(e.A)} />
                                <span className="flex-1 h-px" style={{ background: color.ink }} />
                                <span className="text-[#70747d]">→</span>
                            </div>
                            <div className="flex w-full items-center gap-2 text-xs">
                                <span className="text-[#70747d]">←</span>
                                <span className="flex-1 h-px" style={{ background: color.ink }} />
                                <KeyChip kind="public" role="insider" label="Public B" hex={toHex(e.B)} />
                            </div>
                            <span className="flex items-center gap-1.5 text-[10px] lg:text-xs" style={{ color: color.red }}>
                                <RoleGlyph role="varga" size={14} tint={color.red} /> Varga sees A and B
                            </span>
                        </div>

                        <AnimatePresence>
                            {step === EXCHANGE.combine && (
                                <motion.div key="shared" {...enter} className="col-span-3 grid grid-cols-2 gap-4 text-center">
                                    <div className="flex flex-col items-center gap-1.5">
                                        <span className="text-[10px] lg:text-xs text-[#70747d]">secret a with public B</span>
                                        <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex={toHex(e.aB)} />
                                    </div>
                                    <div className="flex flex-col items-center gap-1.5">
                                        <span className="text-[10px] lg:text-xs text-[#70747d]">secret b with public A</span>
                                        <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex={toHex(e.bA)} />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                )}
                {step === EXCHANGE.oneWay && (
                    <motion.div key="oneway" {...enter} className="flex flex-col items-center gap-6 lg:gap-10">
                        <div className="flex items-center gap-3 lg:gap-5 text-base lg:text-2xl">
                            <span className="px-3 py-1.5 font-mono" style={{ background: color.ink, color: color.paper }}>a</span>
                            <span className="flex flex-col items-center text-xs lg:text-sm">
                                <span>easy →</span>
                                <span style={{ color: color.red }}>← hard</span>
                            </span>
                            <span className="px-3 py-1.5 font-mono" style={{ border: `1.5px solid ${color.ink}` }}>A</span>
                        </div>
                        <span className="text-xs lg:text-sm text-[#70747d] text-center">secret → public in a blink · public → secret: no known way</span>
                    </motion.div>
                )}
                {step === EXCHANGE.recipe && (
                    <motion.ol key="recipe" {...enter} className="flex flex-col gap-3 lg:gap-4 w-full max-w-lg text-sm lg:text-base">
                        {[
                            { t: "Pick a secret number a", v: <KeyChip kind="private" role="architect" label="a" hex={toHex(e.a)} /> },
                            { t: "Public key: A = a · G", v: <KeyChip kind="public" role="architect" label="A" hex={toHex(e.A)} /> },
                            { t: "Receive B, work out a · B", v: <KeyChip kind="public" role="insider" label="B" hex={toHex(e.B)} /> },
                            { t: "Same as the Insider's b · A", v: <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex={toHex(e.aB)} /> },
                        ].map((row, i) => (
                            <motion.li key={i} {...enter} transition={{ ...enter.transition, delay: i * 0.25 }} className="flex items-center justify-between gap-3">
                                <span className="flex items-baseline gap-3"><span className="font-mono text-[#70747d]">{i + 1}</span>{row.t}</span>
                                {row.v}
                            </motion.li>
                        ))}
                    </motion.ol>
                )}
            </AnimatePresence>
        </Frame>
    );
};

// ---- Stage 2: the curve ----

const SMALL = { x: [-2.5, 3] as [number, number], y: [-4, 4] as [number, number] };

export const CurveVisual = ({ step }: { step: number }) => {
    const titles = ["An elliptic curve", "Checking a point", "A mirror image"];
    return (
        <Frame title={titles[step] ?? ""}>
            <CurvePlot curve={CURVE} domain={SMALL} width={420} height={400} className="w-full max-w-[18rem] lg:max-w-md" label="The curve y squared = x cubed minus x plus 1">
                {(s) => (
                    <>
                        {step >= CURVE_STEP.check && <Dot s={s} x={CHECK.x} y={CHECK.y} label="(1, 1)" />}
                        {step >= CURVE_STEP.mirror && (
                            <>
                                <Flip s={s} x={CHECK.x} y={CHECK.y} />
                                <Dot s={s} x={CHECK.x} y={-CHECK.y} label="(1, −1)" tone="result" delay={0.6} />
                            </>
                        )}
                    </>
                )}
            </CurvePlot>
            <Below k={step}>
                {step === CURVE_STEP.equation && <TeX>{String.raw`y^2 = x^3 - x + 1`}</TeX>}
                {step === CURVE_STEP.check && <TeX>{String.raw`1^2 = 1 \qquad 1^3 - 1 + 1 = 1 \quad \checkmark`}</TeX>}
                {step === CURVE_STEP.mirror && <TeX>{String.raw`(-1)^2 = 1^2 = 1`}</TeX>}
            </Below>
        </Frame>
    );
};

// ---- Stage 3: adding points ----

const ADD_DOMAIN = { x: [-2, 4] as [number, number], y: [-6, 6] as [number, number] };

export const AddVisual = ({ step }: { step: number }) => {
    const c = useMemo(() => ({ chord: chord(), tangent: tangent(), hops: multiples(BASE, 4) }), []);
    const titles = ["A line through P and Q", "It meets the curve once more", "Flip it: P + Q", "P + P: the line that just touches", "3P = 2P + P, 4P = 3P + P"];
    const isTangent = step === ADD.tangent;
    const isHops = step === ADD.hops;
    return (
        <Frame title={titles[step] ?? ""}>
            <CurvePlot key={isTangent ? "t" : isHops ? "h" : "c"} curve={CURVE} domain={ADD_DOMAIN} width={420} height={420} className="w-full max-w-[18rem] lg:max-w-md" label="Adding points on the curve y squared = x cubed minus x plus 1">
                {(s) => {
                    if (isHops) {
                        const pts = c.hops.map((p) => p!);
                        return (
                            <>
                                {pts.slice(0, -1).map((p, i) => (
                                    <motion.line key={i} x1={s.x(p.x)} y1={s.y(p.y)} x2={s.x(pts[i + 1].x)} y2={s.y(pts[i + 1].y)} stroke={color.faint} strokeWidth={1.25} strokeDasharray="3 3"
                                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: duration.fast, delay: 0.3 + i * 0.5 }} />
                                ))}
                                {pts.map((p, i) => <Dot key={i} s={s} x={p.x} y={p.y} label={i === 0 ? "P" : `${i + 1}P`} tone={i === pts.length - 1 ? "result" : "ink"} delay={i * 0.5} side={i === 1 ? "left" : "right"} />)}
                            </>
                        );
                    }
                    if (isTangent) {
                        const t = c.tangent.kind === "tangent" ? c.tangent : null;
                        return t && (
                            <>
                                <PlotLine s={s} x={BASE.x} y={BASE.y} m={t.lambda} />
                                <Dot s={s} x={BASE.x} y={BASE.y} label="P" />
                                <Dot s={s} x={t.third.x} y={t.third.y} tone="ghost" delay={0.6} side="left" />
                                <Flip s={s} x={t.third.x} y={t.third.y} delay={0.9} />
                                <Dot s={s} x={t.result.x} y={t.result.y} label="2P" tone="result" delay={1.3} side="left" />
                            </>
                        );
                    }
                    const ch = c.chord.kind === "chord" ? c.chord : null;
                    return ch && (
                        <>
                            <PlotLine s={s} x={CHORD.P.x} y={CHORD.P.y} m={ch.lambda} />
                            <Dot s={s} x={CHORD.P.x} y={CHORD.P.y} label="P" side="left" />
                            <Dot s={s} x={CHORD.Q.x} y={CHORD.Q.y} label="Q" />
                            {step >= ADD.third && <Dot s={s} x={ch.third.x} y={ch.third.y} tone="ghost" label={step === ADD.third ? "?" : undefined} delay={0.2} />}
                            {step >= ADD.flip && <Flip s={s} x={ch.third.x} y={ch.third.y} />}
                            {step >= ADD.flip && <Dot s={s} x={ch.result.x} y={ch.result.y} label="P + Q" tone="result" delay={0.6} />}
                        </>
                    );
                }}
            </CurvePlot>
            <Below k={step}>
                {step === ADD.line && <TeX>{String.raw`P = (-1,\ 1) \qquad Q = (0,\ 1)`}</TeX>}
                {step === ADD.third && <TeX>{String.raw`\text{line } y = 1 \text{ meets the curve at } (1,\ 1)`}</TeX>}
                {step === ADD.flip && <TeX>{String.raw`P + Q = (1,\ -1)`}</TeX>}
                {step === ADD.tangent && <TeX>{String.raw`\text{line } y = x \;\rightarrow\; (-1,\ -1) \;\rightarrow\; 2P = (-1,\ 1)`}</TeX>}
                {step === ADD.hops && <TeX>{String.raw`P,\ 2P,\ 3P,\ 4P = (1, 1),\ (-1, 1),\ (0, -1),\ (3, -5)`}</TeX>}
            </Below>
        </Frame>
    );
};

// ---- Stage 4: back to X25519 ----

const Scatter = () => {
    const pts = useMemo(() => wrapped(), []);
    const s = makeScale({ x: [0, WRAP_P - 1], y: [0, WRAP_P - 1] }, 380, 380);
    return (
        <svg viewBox="0 0 380 380" className="w-full max-w-[16rem] lg:max-w-sm" role="img" aria-label={`The points of y squared = x cubed minus x plus 1 with numbers wrapping at ${WRAP_P}: a scatter with no visible curve`}>
            <Axes scale={s} step={5} origin="edge" />
            {pts.map((p, i) => (
                <motion.circle key={i} cx={s.x(p.x)} cy={s.y(p.y)} r={4} fill={color.ink} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.03, duration: duration.fast }} />
            ))}
        </svg>
    );
};

export const RealVisual = ({ step }: { step: number }) => {
    const e = useMemo(() => exchange(), []);
    const titles = ["Forward: doubling", "Whole numbers that wrap around", "Both sides meet", "Who sent this?"];
    return (
        <Frame title={titles[step] ?? ""}>
            <AnimatePresence mode="wait">
                {step === REAL.fast && (
                    <motion.div key="fast" {...enter} className="flex flex-col items-center gap-5 lg:gap-8">
                        <div className="flex flex-wrap justify-center items-center gap-1.5 lg:gap-2 font-mono text-sm lg:text-xl">
                            {["G", "2G", "4G", "8G", "16G", "…"].map((t, i) => (
                                <motion.span key={t} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.25 }} className="flex items-center gap-1.5 lg:gap-2">
                                    {i > 0 && <span className="text-[#70747d]">→</span>}
                                    <span>{t}</span>
                                </motion.span>
                            ))}
                        </div>
                        <span className="text-xs lg:text-sm text-[#70747d]">255 rounds of doubling and adding reach any a · G</span>
                        <div className="flex items-center gap-3 text-sm lg:text-xl">
                            <span className="font-mono">a · G</span>
                            <span style={{ color: color.red }}>→ a ?</span>
                        </div>
                        <span className="text-xs lg:text-sm" style={{ color: color.red }}>no known shortcut back</span>
                    </motion.div>
                )}
                {step === REAL.wrap && (
                    <motion.div key="wrap" {...enter} className="flex flex-col items-center gap-3">
                        <Scatter />
                        <span className="text-xs lg:text-sm text-[#70747d] text-center">y² = x³ − x + 1, wrapping at {WRAP_P}. X25519 wraps at 2²⁵⁵ − 19.</span>
                    </motion.div>
                )}
                {step === REAL.meet && (
                    <motion.div key="meet" {...enter} className="flex flex-col items-center gap-4 lg:gap-6">
                        <div className="text-sm lg:text-xl"><TeX>{String.raw`a \cdot (b \cdot G) = b \cdot (a \cdot G) = (a \times b) \cdot G`}</TeX></div>
                        <div className="grid grid-cols-[auto_auto] gap-x-3 gap-y-2 items-center text-xs lg:text-sm">
                            <span className="text-right text-[#70747d]">Architect: a · B</span>
                            <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex={toHex(e.aB)} />
                            <span className="text-right text-[#70747d]">Insider: b · A</span>
                            <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex={toHex(e.bA)} />
                        </div>
                        <span className="text-xs lg:text-sm text-[#70747d]">The crew&apos;s real 32-byte numbers</span>
                    </motion.div>
                )}
                {step === REAL.handoff && (
                    <motion.div key="handoff" {...enter} className="flex flex-col items-center gap-4">
                        <div className="flex items-center gap-3 lg:gap-5">
                            <span className="flex flex-col items-center gap-1"><RoleGlyph role="architect" size={22} /><span className="text-[10px] uppercase tracking-[0.15em]">Architect?</span></span>
                            <span className="flex flex-col items-center gap-1" style={{ color: color.red }}><RoleGlyph role="varga" size={22} tint={color.red} /><span className="text-[10px] uppercase tracking-[0.15em]">Varga?</span></span>
                            <span className="text-[#70747d]">→</span>
                            <KeyChip kind="public" role="architect" label="Public A" hex={toHex(e.A)} />
                            <span className="text-[#70747d]">→</span>
                            <span className="flex flex-col items-center gap-1"><RoleGlyph role="insider" size={22} /><span className="text-[10px] uppercase tracking-[0.15em]">Insider</span></span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Frame>
    );
};
