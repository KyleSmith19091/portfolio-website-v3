import { FusedGlyph, RoleGlyph } from "./glyph";
import { color, Role } from "./tokens";

type KeyChipProps = {
    kind: "private" | "public" | "shared";
    role: Role;
    // Second party for shared keys
    with?: Role;
    label?: string;
    // Full hex; shown as a short fingerprint
    hex?: string;
};

export const fingerprint = (hex: string) => (hex.length <= 12 ? hex : `${hex.slice(0, 4)}·${hex.slice(4, 8)}…${hex.slice(-4)}`);

// A key, encoded with the visual grammar: secret = ink fill, public = outline, shared = fill + inner outline
export const KeyChip = ({ kind, role, with: other, label, hex }: KeyChipProps) => {
    const secret = kind !== "public";
    const tampered = role === "varga";
    const ink = tampered ? color.red : color.ink;
    const text = secret ? color.paper : ink;

    return (
        <span
            className="inline-flex items-center gap-2 px-2.5 py-1 align-middle text-xs not-prose"
            style={{
                background: secret ? ink : "transparent",
                color: text,
                border: `1.5px solid ${ink}`,
                boxShadow: kind === "shared" ? `inset 0 0 0 2px ${ink}, inset 0 0 0 3px ${color.paper}` : undefined,
            }}
        >
            {kind === "shared" && other ? (
                <FusedGlyph a={role} b={other} size={12} tint={text} />
            ) : (
                <RoleGlyph role={role} variant={secret ? "secret" : "public"} size={12} tint={text} />
            )}
            <span className="uppercase tracking-[0.15em]">{label ?? kind}</span>
            {hex && <span className="font-mono tabular-nums opacity-80">{fingerprint(hex)}</span>}
        </span>
    );
};
