// Design tokens for "Modern Cryptography Explored". See docs/modern-cryptography/DESIGN.md.
export { ease } from "../editorial";

export const color = {
    paper: "#ffffff",
    ink: "#171717",
    muted: "#70747d",
    faint: "#c4c7cc",
    wash: "#f2f4f5",
    red: "#d7261e",
    redWash: "#fbe9e7",
} as const;

export const duration = {
    fast: 0.4,
    base: 0.8,
    slow: 1.2,
} as const;

export const stagger = {
    item: 0.06,
    byte: 0.015,
} as const;

// Diagonal hatch used for ciphertext surfaces
export const hatch = `repeating-linear-gradient(135deg, ${color.faint} 0 1px, transparent 1px 6px)`;
// Lighter hatch behind glyphs so data stays legible
export const hatchLight = `repeating-linear-gradient(135deg, #e4e6e9 0 1px, transparent 1px 5px)`;

// Glyphs the scramble effect cycles through while "encrypting"
export const cipherGlyphs = "0123456789ABCDEF#%&*+<>/\\=?§¤";

export type Role = "architect" | "insider" | "driver" | "varga";

export const roles: Record<Role, { name: string; short: string; shape: "triangle" | "circle" | "square" | "reticle" }> = {
    architect: { name: "The Architect", short: "ARC", shape: "triangle" },
    insider: { name: "The Insider", short: "INS", shape: "circle" },
    driver: { name: "The Driver", short: "DRV", shape: "square" },
    varga: { name: "Inspector Varga", short: "VRG", shape: "reticle" },
};

// Label style shared across the system
export const labelClass = "text-[11px] lg:text-xs uppercase tracking-[0.2em] text-[#70747d]";
