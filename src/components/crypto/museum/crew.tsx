import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { motion, MotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { ReactNode, useMemo, useState } from "react";
import {
    BufferGeometry, CylinderGeometry, EdgesGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LineBasicMaterial,
    LineSegments,
} from "three";
import { RoleGlyph } from "../glyph";
import { Redacted } from "../redacted";
import { Role, roles } from "../tokens";

const INK = "#171717";

type CrewRole = Exclude<Role, "varga">;

export type CrewMember = {
    role: CrewRole;
    position: [number, number, number];
    scale?: number;
    // Scroll progress window over which this person fades in
    appear: [number, number];
    // Which side of the figure the label hangs
    labelSide: "left" | "right";
    line: ReactNode;
    name: string;
    // Wipe the redaction bar off the name once the card has appeared (the prison ending)
    revealed?: boolean;
};

const segments = (pts: number[][]) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts.flat(), 3));
    return g;
};

// A wireframe mannequin: torso, coat, head and limbs. Identity comes from the HTML label (glyph + role).
// Built imperatively so one transparent material can fade the whole figure in.
const buildFigure = (role: CrewRole) => {
    const mat = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0 });
    const group = new Group();

    // Torso: broad shoulders tapering to the waist
    const torso = new LineSegments(new EdgesGeometry(new CylinderGeometry(0.21, 0.15, 0.55, 7, 1, true)), mat);
    torso.position.y = 1.22;
    // Long coat from the waist, flaring a little
    const coat = new LineSegments(new EdgesGeometry(new CylinderGeometry(0.15, 0.22, 0.48, 7, 1, true)), mat);
    coat.position.y = 0.71;
    // Head: a light, low-poly sphere so it doesn't read as one of the gallery's sculptures
    const head = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.115, 0)), mat);
    head.position.y = 1.67;
    const limbs = new LineSegments(segments([
        // Legs, below the coat
        [-0.08, 0.48, 0], [-0.09, 0, 0], [0.08, 0.48, 0], [0.09, 0, 0],
        // Feet
        [-0.09, 0, 0], [-0.09, 0, -0.1], [0.09, 0, 0], [0.09, 0, -0.1],
        // Arms hanging from the shoulders
        [-0.21, 1.48, 0], [-0.27, 1.12, 0], [-0.27, 1.12, 0], [-0.24, 0.82, 0],
        [0.21, 1.48, 0], [0.27, 1.12, 0], [0.27, 1.12, 0], [0.24, 0.82, 0],
        // Neck
        [0, 1.5, 0], [0, 1.555, 0],
    ]), mat);
    group.add(torso, coat, head, limbs);
    return { group, mat };
};

const Figure = ({ member, progress }: { member: CrewMember; progress: MotionValue<number> }) => {
    const fig = useMemo(() => buildFigure(member.role), [member.role]);

    useFrame(() => {
        const [a, b] = member.appear;
        fig.mat.opacity = Math.min(1, Math.max(0, (progress.get() - a) / (b - a)));
        fig.group.visible = fig.mat.opacity > 0.001;
    });

    const s = member.scale ?? 1;
    return (
        <group position={member.position} scale={s}>
            <primitive object={fig.group} />
            <Label member={member} progress={progress} />
        </group>
    );
};

// HTML card pinned above the figure in 3D space
const Label = ({ member, progress }: { member: CrewMember; progress: MotionValue<number> }) => {
    const [a, b] = member.appear;
    const opacity = useTransform(progress, [a + (b - a) * 0.4, b], [0, 1]);
    const y = useTransform(progress, [a + (b - a) * 0.4, b], [10, 0]);
    const left = member.labelSide === "left";

    return (
        <Html position={[0, 1.95, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <motion.div
                className={`absolute top-0 w-52 lg:w-60 p-2 bg-white/90 ${left ? "right-4 text-right" : "left-4"}`}
                style={{ opacity, y, translateY: "-50%" }}
            >
                <div className={`flex items-center gap-2 mb-1 ${left ? "justify-end" : ""}`}>
                    <RoleGlyph role={member.role} size={12} />
                    <span className="text-lg lg:text-xl tracking-tight font-medium whitespace-nowrap">{roles[member.role].name}</span>
                </div>
                <p className="text-[13px] lg:text-sm leading-snug text-[#171717]">{member.line}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-[#70747d]">
                    {member.revealed ? <RevealedName member={member} progress={progress} /> : <Redacted>{member.name}</Redacted>}
                </p>
            </motion.div>
        </Html>
    );
};

// The name's redaction bar wipes away once the card is fully in
const RevealedName = ({ member, progress }: { member: CrewMember; progress: MotionValue<number> }) => {
    const [open, setOpen] = useState(false);
    useMotionValueEvent(progress, "change", (v) => setOpen(v >= member.appear[1]));
    return <Redacted revealed={open} delay={0.2}>{member.name}</Redacted>;
};

export const Crew = ({ members, progress }: { members: CrewMember[]; progress: MotionValue<number> }) => (
    <group>
        {members.map((m) => <Figure key={m.role} member={m} progress={progress} />)}
    </group>
);
