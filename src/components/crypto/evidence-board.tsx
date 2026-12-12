import { motion, MotionValue, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { RoleGlyph } from "./glyph";
import { color, Role } from "./tokens";

export type EvidenceNode = {
    id: string;
    x: number;
    y: number;
    // Revealed identity once all of its strings are drawn
    role?: Role;
    label: string;
};

export type EvidenceEdge = {
    from: string;
    to: string;
    // Metadata observed on this link, e.g. "02:14 · 3.1 KB"
    note: string;
};

type EvidenceBoardProps = {
    nodes: EvidenceNode[];
    edges: EvidenceEdge[];
    width?: number;
    height?: number;
};

// Pins and red string that draw in as the board scrolls through the viewport (used in the metadata twist)
export const EvidenceBoard = ({ nodes, edges, width = 720, height = 420 }: EvidenceBoardProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "center 0.45"] });
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const span = 1 / edges.length;

    return (
        <div ref={ref} className="not-prose relative w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[560px]" role="img" aria-label="Evidence board linking participants through message metadata">
                {edges.map((e, i) => (
                    <Strand key={i} a={byId[e.from]} b={byId[e.to]} note={e.note} progress={scrollYProgress} start={i * span} end={(i + 1) * span} />
                ))}
                {nodes.map((n) => {
                    // A node is identified once every string touching it has been drawn
                    const lastEdge = Math.max(...edges.map((e, i) => (e.from === n.id || e.to === n.id ? i : -1)));
                    return <Pin key={n.id} node={n} progress={scrollYProgress} at={(lastEdge + 1) * span} />;
                })}
                {edges.map((e, i) => (
                    <Label key={i} a={byId[e.from]} b={byId[e.to]} note={e.note} progress={scrollYProgress} start={i * span} end={(i + 1) * span} />
                ))}
                {nodes.map((n) => <circle key={n.id} cx={n.x} cy={n.y - PIN} r={4.5} fill={color.red} />)}
            </svg>
        </div>
    );
};

const PIN = 30;

type StringProps = { a: EvidenceNode; b: EvidenceNode; note?: string; progress: MotionValue<number>; start: number; end: number };

// Quadratic from pin to pin that sags under gravity; returns path and label position
const geometry = (a: EvidenceNode, b: EvidenceNode) => {
    const ay = a.y - PIN, by = b.y - PIN;
    const mx = (a.x + b.x) / 2;
    const my = (ay + by) / 2 + 30 + Math.abs(b.x - a.x) * 0.06;
    return { d: `M${a.x} ${ay} Q${mx} ${my} ${b.x} ${by}`, lx: mx, ly: 0.25 * ay + 0.5 * my + 0.25 * by };
};

const Strand = ({ a, b, progress, start, end }: StringProps) => {
    const pathLength = useTransform(progress, [start, end], [0, 1]);
    return <motion.path d={geometry(a, b).d} fill="none" stroke={color.red} strokeWidth={1.75} style={{ pathLength }} />;
};

// Metadata label on a solid backing, fades in once its string is mostly drawn
const Label = ({ a, b, note = "", progress, start, end }: StringProps) => {
    const opacity = useTransform(progress, [start + (end - start) * 0.6, end], [0, 1]);
    const { lx, ly } = geometry(a, b);
    const w = note.length * 7.2 + 16;
    return (
        <motion.g style={{ opacity }}>
            <rect x={lx - w / 2} y={ly - 11} width={w} height={22} fill={color.paper} stroke={color.red} strokeWidth={1} />
            <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fill={color.red} className="font-mono">{note}</text>
        </motion.g>
    );
};

type PinProps = { node: EvidenceNode; progress: MotionValue<number>; at: number };

const Pin = ({ node, progress, at }: PinProps) => {
    const known = useTransform(progress, [at - 0.02, at], [0, 1]);
    const unknown = useTransform(known, (v) => 1 - v);

    return (
        <g transform={`translate(${node.x} ${node.y})`}>
            <rect x={-44} y={-30} width={88} height={60} fill={color.paper} stroke={color.ink} strokeWidth={1.25} />
            <motion.text y={6} textAnchor="middle" fontSize="22" fill={color.faint} style={{ opacity: unknown }}>?</motion.text>
            {node.role && (
                <motion.g style={{ opacity: known }}>
                    <g transform="translate(-8 -16)"><RoleGlyph role={node.role} variant="secret" size={16} /></g>
                </motion.g>
            )}
            <text y={20} textAnchor="middle" fontSize="9" letterSpacing="1.8" fill={color.muted}>{node.label.toUpperCase()}</text>
        </g>
    );
};
