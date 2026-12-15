import { Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { MotionValue } from "framer-motion";
import { useMemo, useRef } from "react";
import { BoxGeometry, EdgesGeometry, Mesh, Vector3 } from "three";
import { Crew, CrewMember } from "./crew";

// Gallery 9 of the Halvorsen Museum, drawn as black wireframe on white like the home page sphere.
// Coordinates: x across the hall, y up, z into the hall. The Lantern Bearer hangs on the back wall.

const INK = "#171717";
const FAINT = "#d3d6da";
const HALL = { w: 12, h: 5.5, near: 6, far: -24 };
const PAINTING = { x: 0, y: 2.55, z: HALL.far + 0.04 };

type V3 = [number, number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

// Box drawn as its 12 edges
const EdgeBox = ({ size, position, color = INK }: { size: V3; position: V3; color?: string }) => {
    const geo = useMemo(() => new EdgesGeometry(new BoxGeometry(...size)), [size[0], size[1], size[2]]);
    return (
        <lineSegments geometry={geo} position={position}>
            <lineBasicMaterial color={color} />
        </lineSegments>
    );
};

// Axis-aligned rectangle in the plane facing ±x (side walls) or +z (back wall)
const rect = (cx: number, cy: number, w: number, h: number): [number, number][] => [
    [cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2], [cx - w / 2, cy - h / 2],
];

// A framed picture on a side wall: double frame plus a small wall label
const SideFrame = ({ side, z, w, h, y = 2.4 }: { side: 1 | -1; z: number; w: number; h: number; y?: number }) => {
    const x = side * (HALL.w / 2 - 0.02);
    const toWall = (pts: [number, number][]): V3[] => pts.map(([u, v]) => [x, v, z + u * -side]);
    return (
        <group>
            <Line points={toWall(rect(0, y, w, h))} color={INK} lineWidth={1.2} />
            <Line points={toWall(rect(0, y, w - 0.24, h - 0.24))} color={INK} lineWidth={0.8} />
            <Line points={toWall(rect(w / 2 + 0.35, y - h / 2 + 0.25, 0.34, 0.22))} color={FAINT} lineWidth={0.8} />
        </group>
    );
};

// The Lantern Bearer: a cloaked figure holding a lantern at arm's length, in a heavy double frame
const Painting = () => {
    const { x, y, z } = PAINTING;
    const at = (pts: [number, number][]): V3[] => pts.map(([u, v]) => [x + u, y + v, z]);
    const circle = (cx: number, cy: number, r: number, n = 28): [number, number][] =>
        Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);
    const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 20): [number, number][] =>
        Array.from({ length: n + 1 }, (_, i) => {
            const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
            return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        });
    const lantern: [number, number] = [0.66, 0.04];
    const rays = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [
            [lantern[0] + 0.3 * Math.cos(a), lantern[1] + 0.3 * Math.sin(a)],
            [lantern[0] + 0.55 * Math.cos(a), lantern[1] + 0.55 * Math.sin(a)],
        ] as [number, number][];
    });

    return (
        <group>
            <Line points={at(rect(0, 0, 3.3, 4.1))} color={INK} lineWidth={2} />
            <Line points={at(rect(0, 0, 3.0, 3.8))} color={INK} lineWidth={1} />
            <Line points={at(rect(0, 0, 2.8, 3.6))} color={INK} lineWidth={0.8} />
            {/* Ground */}
            <Line points={at([[-1.3, -1.45], [1.3, -1.45]])} color={INK} lineWidth={0.8} />
            {/* Head under a hood */}
            <Line points={at(circle(-0.2, 0.86, 0.17))} color={INK} lineWidth={1} />
            <Line points={at(arc(-0.2, 0.88, 0.3, 200, -20))} color={INK} lineWidth={1.1} />
            {/* Cloak, falling from the hood to the ground */}
            <Line points={at([[-0.48, 0.78], [-0.6, 0.2], [-0.84, -1.45]])} color={INK} lineWidth={1.1} />
            <Line points={at([[0.08, 0.78], [0.14, 0.3], [0.42, -1.45]])} color={INK} lineWidth={1.1} />
            {/* Folds */}
            <Line points={at([[-0.36, 0.42], [-0.44, -0.4], [-0.5, -1.45]])} color={FAINT} lineWidth={0.8} />
            <Line points={at([[-0.12, 0.5], [-0.1, -0.5], [-0.04, -1.45]])} color={FAINT} lineWidth={0.8} />
            <Line points={at([[0.1, -0.2], [0.2, -1.45]])} color={FAINT} lineWidth={0.8} />
            {/* Arm reaching out from the cloak */}
            <Line points={at([[0.12, 0.36], [0.44, 0.3], [0.66, 0.36]])} color={INK} lineWidth={1} />
            {/* Lantern hanging from the hand */}
            <Line points={at([[0.66, 0.36], [0.66, 0.24]])} color={INK} lineWidth={0.9} />
            <Line points={at([[0.57, 0.2], [0.75, 0.2], [0.66, 0.26], [0.57, 0.2]])} color={INK} lineWidth={0.9} />
            <Line points={at([[0.58, 0.2], [0.74, 0.2], [0.71, -0.12], [0.61, -0.12], [0.58, 0.2]])} color={INK} lineWidth={1} />
            <Line points={at([[0.66, 0.1], [0.69, 0.03], [0.66, -0.05], [0.63, 0.03], [0.66, 0.1]])} color={INK} lineWidth={0.8} />
            {rays.map((r, i) => <Line key={i} points={at(r)} color={FAINT} lineWidth={0.8} />)}
        </group>
    );
};

// Brass posts and a sagging rope keeping visitors back from the painting
const Barrier = () => {
    const z = PAINTING.z + 2.2;
    const posts: V3[] = [[-1.9, 0, z], [0, 0, z], [1.9, 0, z]];
    const rope = (a: V3, b: V3): V3[] =>
        Array.from({ length: 13 }, (_, i) => {
            const t = i / 12;
            return [lerp(a[0], b[0], t), 0.95 - Math.sin(Math.PI * t) * 0.2, z];
        });
    return (
        <group>
            {posts.map((p, i) => <Line key={i} points={[p, [p[0], 0.95, z]]} color={INK} lineWidth={1.2} />)}
            <Line points={rope(posts[0], posts[1])} color={INK} lineWidth={1} />
            <Line points={rope(posts[1], posts[2])} color={INK} lineWidth={1} />
        </group>
    );
};

// A plinth with a slowly turning wireframe sculpture, a nod to the home page sphere
const Plinth = ({ position }: { position: V3 }) => {
    const ref = useRef<Mesh>(null);
    useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.15; });
    return (
        <group position={position}>
            <EdgeBox size={[0.8, 1.1, 0.8]} position={[0, 0.55, 0]} />
            <mesh ref={ref} position={[0, 1.55, 0]}>
                <icosahedronGeometry args={[0.38, 1]} />
                <meshBasicMaterial color={INK} wireframe />
            </mesh>
        </group>
    );
};

const Hall = () => {
    const { w, h, near, far } = HALL;
    const floor = useMemo(() => {
        const lines: V3[][] = [];
        for (let x = -w / 2; x <= w / 2 + 1e-6; x += 1.5) lines.push([[x, 0, near], [x, 0, far]]);
        for (let z = far; z <= near + 1e-6; z += 1.5) lines.push([[-w / 2, 0, z], [w / 2, 0, z]]);
        return lines;
    }, [w, near, far]);

    const corners: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];

    return (
        <group>
            {floor.map((l, i) => <Line key={i} points={l} color={FAINT} lineWidth={0.6} />)}
            {/* Long edges of the hall */}
            {corners.map(([x, y], i) => <Line key={i} points={[[x, y, near], [x, y, far]]} color={INK} lineWidth={1} />)}
            {/* Back wall */}
            <Line points={[...corners.map(([x, y]) => [x, y, far] as V3), [-w / 2, 0, far]]} color={INK} lineWidth={1.2} />
            {/* Skylights */}
            {[-3, -9, -15, -21].map((z) => (
                <Line key={z} points={[[-2, h, z + 1.6], [2, h, z + 1.6], [2, h, z - 1.6], [-2, h, z - 1.6], [-2, h, z + 1.6]]} color={FAINT} lineWidth={0.8} />
            ))}
            {/* Columns */}
            {[0, -6, -12, -18].flatMap((z) => [-1, 1].map((s) => (
                <EdgeBox key={`${z}${s}`} size={[0.45, h, 0.45]} position={[s * (w / 2 - 1.2), h / 2, z]} />
            )))}
            {/* Pictures on the side walls */}
            <SideFrame side={-1} z={-3} w={2.2} h={1.6} />
            <SideFrame side={1} z={-3.5} w={1.4} h={1.9} />
            <SideFrame side={-1} z={-9} w={1.5} h={2.1} />
            <SideFrame side={1} z={-9.2} w={2.4} h={1.5} />
            <SideFrame side={-1} z={-15} w={2.0} h={1.4} />
            <SideFrame side={1} z={-15.4} w={1.6} h={2.2} />
            <SideFrame side={-1} z={-21} w={1.3} h={1.7} />
            <SideFrame side={1} z={-21} w={1.3} h={1.7} />
            <Plinth position={[-2.6, 0, -7.5]} />
            <Plinth position={[2.6, 0, -13.5]} />
        </group>
    );
};

// Camera path through the pinned prologue, as keyframes over scroll progress:
// dolly down the hall → hold on the painting → pull back to a three-quarter view of the crew → slow drift
type Key = { at: number; pos: V3; look: V3 };
const PATH: Key[] = [
    { at: 0, pos: [0, 3.3, 8.5], look: [0, 2.1, PAINTING.z] },
    { at: 0.3, pos: [0, 2.55, PAINTING.z + 5.6], look: [0, PAINTING.y, PAINTING.z] },
    { at: 0.44, pos: [0, 2.5, PAINTING.z + 5.3], look: [0, PAINTING.y - 0.05, PAINTING.z] },
    { at: 0.6, pos: [4.4, 3.1, PAINTING.z + 10.8], look: [-0.4, 1.55, PAINTING.z + 2.6] },
    { at: 1, pos: [3.5, 2.85, PAINTING.z + 11.4], look: [-0.3, 1.5, PAINTING.z + 2.6] },
];

const sample = (p: number, out: { pos: Vector3; look: Vector3 }) => {
    let i = 0;
    while (i < PATH.length - 2 && p > PATH[i + 1].at) i++;
    const a = PATH[i], b = PATH[i + 1];
    const t = smooth(Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at))));
    out.pos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t));
    out.look.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
};

// The crew, standing around the portrait. They appear one at a time once the camera pulls back.
export const CREW: CrewMember[] = [
    {
        role: "architect",
        position: [-2.3, 0, PAINTING.z + 3.3],
        scale: 1.12,
        appear: [0.6, 0.68],
        labelSide: "left",
        line: "Plans the job. Four before this one, never caught.",
        name: "Henrik Vos",
    },
    {
        role: "insider",
        position: [2.1, 0, PAINTING.z + 3.7],
        scale: 1.04,
        appear: [0.7, 0.78],
        labelSide: "right",
        line: "Night-shift conservator. Knows when the vault opens.",
        name: "Mara Lindqvist",
    },
    {
        role: "driver",
        position: [0.5, 0, PAINTING.z + 5.4],
        scale: 1.1,
        appear: [0.8, 0.88],
        labelSide: "right",
        line: "Gets the painting out of the city. Keeps every message on a laptop.",
        name: "Teo Marchetti",
    },
];

// Scroll progress drives the camera along PATH; the pointer adds a little parallax
export const MuseumScene = ({ progress, reduced }: { progress: MotionValue<number>; reduced: boolean }) => {
    const { camera, pointer } = useThree();
    const eased = useRef(0);
    const at = useMemo(() => ({ pos: new Vector3(), look: new Vector3() }), []);

    useFrame((_, dt) => {
        // Damped follow so scroll steps feel like a dolly, not a jump
        const goal = progress.get();
        eased.current = reduced ? goal : lerp(eased.current, goal, 1 - Math.exp(-dt * 5));
        sample(Math.min(1, Math.max(0, eased.current)), at);
        const sway = reduced ? 0 : 0.35;
        camera.position.set(at.pos.x + pointer.x * sway, at.pos.y + pointer.y * sway * 0.4, at.pos.z);
        camera.lookAt(at.look);
    });

    return (
        <group>
            <Hall />
            <Barrier />
            <Painting />
            <Crew members={CREW} progress={progress} />
        </group>
    );
};
