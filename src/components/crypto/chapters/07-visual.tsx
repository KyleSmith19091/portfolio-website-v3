import { ReactNode, useMemo } from "react";
import { fingerprint } from "../key-chip";
import { color, hatchLight, labelClass } from "../tokens";
import { protocol } from "@/lib/crypto-math/finale-demo";
import { hex } from "@/lib/crypto-math/plan-line";

const toHex = (b: Uint8Array) => Array.from(b, hex).join("");

const Val = ({ v, tone = "public" }: { v: Uint8Array; tone?: "public" | "secret" | "cipher" }) => (
    <span
        className="font-mono text-[10px] lg:text-xs px-1.5 py-0.5"
        style={tone === "secret" ? { background: color.ink, color: color.paper } : tone === "cipher" ? { backgroundImage: hatchLight, outline: `1px solid ${color.faint}` } : { border: `1.5px solid ${color.ink}` }}
    >
        {fingerprint(toHex(v))}
    </span>
);

// The whole protocol, one stage per row, with the crew's real values
export const WholeProtocol = () => {
    const p = useMemo(() => protocol(), []);
    const rows: { name: string; what: string; body: ReactNode }[] = [
        {
            name: "Ed25519",
            what: "ahead of time: signing keys, swapped in person",
            body: <><Val v={p.signing.architect} /><Val v={p.signing.insider} /></>,
        },
        {
            name: "X25519 + Ed25519",
            what: "fresh public numbers, each one signed",
            body: <><Val v={p.exchange.A} /><span className="text-[10px] lg:text-xs">✓</span><Val v={p.exchange.B} /><span className="text-[10px] lg:text-xs">✓</span></>,
        },
        {
            name: "Hash",
            what: "shared secret → 32-byte AES key",
            body: <><Val v={p.shared} tone="secret" /><span className="text-[#70747d]">→</span><Val v={p.key} tone="secret" /></>,
        },
        {
            name: "AES-GCM",
            what: "nonce + message + tag",
            body: <><Val v={p.nonce} /><Val v={p.ciphertext} tone="cipher" /><span className="font-mono text-[10px] lg:text-xs px-1.5 py-0.5" style={{ background: color.wash }}>{fingerprint(toHex(p.tag))}</span></>,
        },
    ];
    return (
        <div className="w-full max-w-3xl flex flex-col items-center">
            <div className={`${labelClass} mb-4 lg:mb-8 text-center h-4`}>The whole protocol</div>
            <div className="flex flex-col gap-3 lg:gap-5 w-full max-w-xl">
                {rows.map((r, i) => (
                    <div key={r.name} className="flex flex-col gap-1.5 px-3 py-2.5 lg:px-4 lg:py-3" style={{ border: `1.5px solid ${color.ink}` }}>
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm lg:text-base">{i + 1} · {r.name}</span>
                            <span className="text-[10px] lg:text-xs text-[#70747d] text-right">{r.what}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">{r.body}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};
