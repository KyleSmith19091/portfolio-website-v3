import { color, Role, roles } from "./tokens";

type RoleGlyphProps = {
    role: Role;
    // secret = solid fill, public = outline (see DESIGN.md §3)
    variant?: "public" | "secret";
    size?: number;
    // Stroke/fill override, e.g. white when drawn on an ink surface
    tint?: string;
    className?: string;
};

export const RoleGlyph = ({ role, variant = "public", size = 16, tint, className }: RoleGlyphProps) => {
    const shape = roles[role].shape;
    const ink = tint ?? (shape === "reticle" ? color.red : color.ink);
    const fill = variant === "secret" ? ink : "none";
    const sw = 1.5;

    return (
        <svg width={size} height={size} viewBox="0 0 16 16" className={`inline-block shrink-0 ${className ?? ""}`} aria-label={roles[role].name} role="img">
            {shape === "triangle" && <path d="M8 1.8 L14.6 14 H1.4 Z" fill={fill} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />}
            {shape === "circle" && <circle cx="8" cy="8" r="6.4" fill={fill} stroke={ink} strokeWidth={sw} />}
            {shape === "square" && <rect x="2" y="2" width="12" height="12" fill={fill} stroke={ink} strokeWidth={sw} />}
            {shape === "reticle" && (
                // Mirrors the site's cursor: four corner brackets around a dot
                <g fill="none" stroke={ink} strokeWidth={sw}>
                    <path d="M1 5 V1 H5 M11 1 H15 V5 M15 11 V15 H11 M5 15 H1 V11" />
                    <circle cx="8" cy="8" r="1.6" fill={ink} stroke="none" />
                </g>
            )}
        </svg>
    );
};

// Two glyphs fused, for keys derived from two parties (e.g. a shared secret)
export const FusedGlyph = ({ a, b, size = 16, tint }: { a: Role; b: Role; size?: number; tint?: string }) => (
    <span className="inline-flex items-center -space-x-1">
        <RoleGlyph role={a} variant="secret" size={size} tint={tint} />
        <RoleGlyph role={b} variant="secret" size={size} tint={tint} />
    </span>
);
