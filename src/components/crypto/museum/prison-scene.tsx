import { Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { MotionValue } from "framer-motion";
import { useMemo, useRef } from "react";
import { BoxGeometry, EdgesGeometry, Vector3 } from "three";
import { Crew, CrewMember } from "./crew";

// The ending: three cells side by side, drawn in the same black-wireframe style as the museum hall.
// Coordinates: x along the cell block, y up, z towards the corridor (the bars are at z = CELL.front).

const INK = "#171717";
const FAINT = "#d3d6da";
const CELL = { w: 3, h: 3.2, back: -2.6, front: 0.6 };
const CELLS = [-3.2, 0, 3.2];

type V3 = [number, number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

const EdgeBox = ({ size, position, color = INK }: { size: V3; position: V3; color?: string }) => {
    const geo = useMemo(() => new EdgesGeometry(new BoxGeometry(...size)), [size[0], size[1], size[2]]);
    return (
        <lineSegments geometry={geo} position={position}>
            <lineBasicMaterial color={color} />
        </lineSegments>
    );
};

// One cell: walls, a bunk, a small barred window, and bars across the front
const Cell = ({ x }: { x: number }) => {
    const { w, h, back, front } = CELL;
    const l = x - w / 2, r = x + w / 2;
    const bars = Array.from({ length: 11 }, (_, i) => l + 0.15 + (i * (w - 0.3)) / 10);
    return (
        <group>
            {/* Back wall and side walls, as outlines */}
            <Line points={[[l, 0, back], [r, 0, back], [r, h, back], [l, h, back], [l, 0, back]]} color={INK} lineWidth={1} />
            <Line points={[[l, 0, back], [l, 0, front]]} color={INK} lineWidth={1} />
            <Line points={[[r, 0, back], [r, 0, front]]} color={INK} lineWidth={1} />
            <Line points={[[l, h, back], [l, h, front]]} color={INK} lineWidth={1} />
            <Line points={[[r, h, back], [r, h, front]]} color={INK} lineWidth={1} />
            {/* Bunk along the back wall */}
            <EdgeBox size={[w * 0.62, 0.4, 0.8]} position={[x - w * 0.12, 0.2, back + 0.45]} />
            {/* Barred window high on the back wall */}
            <Line points={[[x + 0.6, 2.2, back], [x + 1.2, 2.2, back], [x + 1.2, 2.7, back], [x + 0.6, 2.7, back], [x + 0.6, 2.2, back]]} color={INK} lineWidth={0.9} />
            {[0.75, 0.9, 1.05].map((u) => <Line key={u} points={[[x + u, 2.2, back], [x + u, 2.7, back]]} color={INK} lineWidth={0.7} />)}
            {/* Bars */}
            <Line points={[[l, h, front], [r, h, front]]} color={INK} lineWidth={1.6} />
            <Line points={[[l, 0, front], [r, 0, front]]} color={INK} lineWidth={1.6} />
            <Line points={[[l, 1.6, front], [r, 1.6, front]]} color={INK} lineWidth={1} />
            {bars.map((bx) => <Line key={bx} points={[[bx, 0, front], [bx, h, front]]} color={INK} lineWidth={1.2} />)}
        </group>
    );
};

const Block = () => {
    const floor = useMemo(() => {
        const lines: V3[][] = [];
        for (let x = -6; x <= 6 + 1e-6; x += 1) lines.push([[x, 0, CELL.back], [x, 0, 5]]);
        for (let z = CELL.back; z <= 5 + 1e-6; z += 1) lines.push([[-6, 0, z], [6, 0, z]]);
        return lines;
    }, []);
    return (
        <group>
            {floor.map((l, i) => <Line key={i} points={l} color={FAINT} lineWidth={0.6} />)}
            {CELLS.map((x) => <Cell key={x} x={x} />)}
            {/* Corridor lights */}
            {CELLS.map((x) => <Line key={x} points={[[x - 0.5, 3.6, 2.2], [x + 0.5, 3.6, 2.2]]} color={FAINT} lineWidth={2} />)}
        </group>
    );
};

// Camera: close on the middle cell's bars → pull back down the corridor to see all three → slow drift
type Key = { at: number; pos: V3; look: V3 };
const PATH: Key[] = [
    { at: 0, pos: [0, 1.7, 2.6], look: [0, 1.4, -1] },
    { at: 0.35, pos: [0, 2.1, 6.5], look: [0, 1.4, -0.6] },
    { at: 0.7, pos: [3.6, 2.7, 8.6], look: [-0.4, 1.3, -0.8] },
    { at: 1, pos: [3.2, 2.6, 9.2], look: [-0.3, 1.3, -0.8] },
];

const sample = (p: number, out: { pos: Vector3; look: Vector3 }) => {
    let i = 0;
    while (i < PATH.length - 2 && p > PATH[i + 1].at) i++;
    const a = PATH[i], b = PATH[i + 1];
    const t = smooth(Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))));
    out.pos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t));
    out.look.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
};

// The same three people as the opening scene, one per cell. Names no longer redacted.
export const INMATES: CrewMember[] = [
    {
        role: "architect",
        position: [-3.2, 0, -0.9],
        scale: 1.12,
        appear: [0.3, 0.42],
        labelSide: "left",
        line: "Planned five jobs. Caught on this one.",
        name: "Henrik Vos",
        revealed: true,
    },
    {
        role: "insider",
        position: [0, 0, -0.7],
        scale: 1.04,
        appear: [0.05, 0.18],
        labelSide: "right",
        line: "Knew when the vault opened. So did the phone mast.",
        name: "Mara Lindqvist",
        revealed: true,
    },
    {
        role: "driver",
        position: [3.2, 0, -0.9],
        scale: 1.1,
        appear: [0.45, 0.57],
        labelSide: "right",
        line: "Kept every message. None of them were ever read.",
        name: "Teo Marchetti",
        revealed: true,
    },
];

// Scroll progress drives the camera along PATH; the pointer adds a little parallax
export const PrisonScene = ({ progress, reduced }: { progress: MotionValue<number>; reduced: boolean }) => {
    const { camera, pointer } = useThree();
    const eased = useRef(0);
    const at = useMemo(() => ({ pos: new Vector3(), look: new Vector3() }), []);

    useFrame((_, dt) => {
        const goal = progress.get();
        eased.current = reduced ? goal : lerp(eased.current, goal, 1 - Math.exp(-dt * 5));
        sample(Math.min(1, Math.max(0, eased.current)), at);
        const sway = reduced ? 0 : 0.3;
        camera.position.set(at.pos.x + pointer.x * sway, at.pos.y + pointer.y * sway * 0.4, at.pos.z);
        camera.lookAt(at.look);
    });

    return (
        <group>
            <Block />
            <Crew members={INMATES} progress={progress} />
        </group>
    );
};
