import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Figure } from "../figure";
import { RoleGlyph } from "../glyph";
import { color, duration, ease, labelClass, Role } from "../tokens";

type Pt = { x: number; y: number };

const nodes: Record<Exclude<Role, "varga">, Pt> = {
    architect: { x: 90, y: 80 },
    insider: { x: 550, y: 80 },
    driver: { x: 90, y: 330 },
};
const HUB: Pt = { x: 320, y: 205 };
const VARGA: Pt = { x: 550, y: 330 };

export type WireMessage = { from: Exclude<Role, "varga">; to: Exclude<Role, "varga">; time: string; text: string };

const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// Sender → hub for the first half, hub → recipient for the second
const along = (from: Pt, to: Pt, t: number) => (t < 0.5 ? lerp(from, HUB, t * 2) : lerp(HUB, to, (t - 0.5) * 2));

// Seconds per message crossing, and how long the full log is held before the loop restarts
const PER_MESSAGE = 2.2;
const HOLD = 3;

// Loops on a timer: each message crosses the network in turn. As it passes the hub, Varga's tap copies it
// and it lands in her log, in the clear. Runs only while on screen; reduced motion shows the finished log.
export const WiretapDiagram = ({ messages }: { messages: WireMessage[] }) => {
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, { margin: "-80px" });
    const reduced = useReducedMotion();
    const [p, setP] = useState(0);

    useEffect(() => {
        if (reduced) { setP(1); return; }
        if (!inView) return;
        const sending = messages.length * PER_MESSAGE;
        let raf = 0;
        let start = 0;
        const tick = (t: number) => {
            if (!start) start = t;
            const elapsed = ((t - start) / 1000) % (sending + HOLD);
            setP(Math.min(1, elapsed / sending));
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [inView, reduced, messages.length]);

    const N = messages.length;
    const local = (i: number) => clamp01(p * N - i);

    return (
        <div ref={ref} className="relative w-full">
                <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_13rem] items-center">
                    <svg viewBox="0 0 640 400" className="w-full" role="img" aria-label="Network diagram: the Architect, the Insider and the Driver exchange messages through a shared network. Inspector Varga's tap on the network copies every message.">
                        {/* Links */}
                        {Object.values(nodes).map((pt, i) => (
                            <line key={i} x1={pt.x} y1={pt.y} x2={HUB.x} y2={HUB.y} stroke={color.faint} strokeWidth={1.25} />
                        ))}
                        <line x1={HUB.x} y1={HUB.y} x2={VARGA.x} y2={VARGA.y} stroke={color.red} strokeWidth={1.25} strokeDasharray="4 4" />

                        {/* Hub */}
                        <circle cx={HUB.x} cy={HUB.y} r={22} fill={color.paper} stroke={color.ink} strokeWidth={1.25} />
                        <text x={HUB.x} y={HUB.y - 32} textAnchor="middle" fontSize="10" letterSpacing="2" fill={color.muted}>NETWORK</text>

                        {/* Crew */}
                        {(Object.keys(nodes) as (keyof typeof nodes)[]).map((r) => (
                            <g key={r} transform={`translate(${nodes[r].x - 14} ${nodes[r].y - 14})`}>
                                <rect x={-6} y={-6} width={40} height={40} fill={color.paper} />
                                <RoleGlyph role={r} size={28} />
                            </g>
                        ))}
                        <text x={nodes.architect.x} y={nodes.architect.y - 30} textAnchor="middle" fontSize="10" letterSpacing="2" fill={color.muted}>ARCHITECT</text>
                        <text x={nodes.insider.x} y={nodes.insider.y - 30} textAnchor="middle" fontSize="10" letterSpacing="2" fill={color.muted}>INSIDER</text>
                        <text x={nodes.driver.x} y={nodes.driver.y + 40} textAnchor="middle" fontSize="10" letterSpacing="2" fill={color.muted}>DRIVER</text>

                        {/* Varga */}
                        <g transform={`translate(${VARGA.x - 14} ${VARGA.y - 14})`}>
                            <rect x={-6} y={-6} width={40} height={40} fill={color.paper} />
                            <RoleGlyph role="varga" size={28} />
                        </g>
                        <text x={VARGA.x} y={VARGA.y + 40} textAnchor="middle" fontSize="10" letterSpacing="2" fill={color.red}>VARGA</text>

                        {/* Packets in flight, plus the copy her tap takes at the hub */}
                        {messages.map((m, i) => {
                            const t = local(i);
                            if (t <= 0 || t >= 1) return null;
                            const at = along(nodes[m.from], nodes[m.to], t);
                            const copy = t > 0.5 ? lerp(HUB, VARGA, clamp01((t - 0.5) * 2.2)) : null;
                            return (
                                <g key={i}>
                                    <Packet at={at} text={m.text} />
                                    {copy && <Packet at={copy} text={m.text} red />}
                                </g>
                            );
                        })}
                    </svg>

                    {/* Varga's log */}
                    <div className="space-y-3 min-h-[16rem] lg:pt-6">
                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em]" style={{ color: color.red }}>
                            <RoleGlyph role="varga" size={11} /> Varga&apos;s log
                        </div>
                        <ul className="space-y-3">
                            <AnimatePresence initial={false}>
                                {messages.map((m, i) => local(i) > 0.75 && (
                                    <motion.li
                                        key={i}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: duration.fast, ease }}
                                        className="space-y-1"
                                    >
                                        <div className={`${labelClass} flex items-center gap-2 tabular-nums`}>
                                            <span>{m.time}</span>
                                            <RoleGlyph role={m.from} size={9} /> → <RoleGlyph role={m.to} size={9} />
                                        </div>
                                        <div className="text-sm leading-snug">{m.text}</div>
                                    </motion.li>
                                ))}
                            </AnimatePresence>
                        </ul>
                    </div>
                </div>
        </div>
    );
};

// The diagram as a numbered figure, for use outside a Stage
export const Wiretap = ({ messages, n = "1.1" }: { messages: WireMessage[]; n?: string }) => (
    <Figure
        n={n}
        title="What the wiretap sees"
        width="wide"
        caption="The crew's first messages. Every packet passes through the network, and Varga's tap copies each one as it goes by. Nothing is encrypted, so her log reads exactly like theirs."
    >
        <WiretapDiagram messages={messages} />
    </Figure>
);

const Packet = ({ at, text, red }: { at: Pt; text: string; red?: boolean }) => {
    const label = text.length > 14 ? `${text.slice(0, 13)}…` : text;
    const ink = red ? color.red : color.ink;
    return (
        <g transform={`translate(${at.x} ${at.y})`}>
            <rect x={-46} y={-10} width={92} height={20} fill={color.paper} stroke={ink} strokeWidth={1.25} />
            <text y={3.5} textAnchor="middle" fontSize="9.5" fill={ink} className="font-mono">{label}</text>
        </g>
    );
};
