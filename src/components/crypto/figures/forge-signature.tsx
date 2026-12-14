import { useMemo, useState } from "react";
import TeX from "../../math";
import { Control, Figure } from "../figure";
import { fingerprint } from "../key-chip";
import { color, labelClass } from "../tokens";
import { ARCHITECT_SIGNING, MESSAGE, VARGA_SIGNING, keyOf, signTrace, verifyTrace } from "@/lib/crypto-math/ed25519-demo";
import { encode, hex } from "@/lib/crypto-math/plan-line";

const toHex = (b: Uint8Array) => Array.from(b, hex).join("");
const bigHex = (n: bigint) => n.toString(16).padStart(64, "0");

type Signer = "architect" | "varga";

// Fig 6.1: edit a signed message and watch the check fail; let Varga sign it and watch it fail too;
// only the Architect's key makes it pass. Every value is computed live by ed25519-demo.ts.
export const ForgeSignature = () => {
    const architectP = useMemo(() => keyOf(ARCHITECT_SIGNING).PBytes, []);
    const [text, setText] = useState(MESSAGE);
    // The signature on the table, and who made it, for which message
    const [signed, setSigned] = useState<{ by: Signer; message: string }>({ by: "architect", message: MESSAGE });
    const signature = useMemo(() => signTrace(signed.by === "architect" ? ARCHITECT_SIGNING : VARGA_SIGNING, encode(signed.message)).signature, [signed]);
    const check = useMemo(() => verifyTrace(architectP, encode(text), signature), [architectP, text, signature]);

    const verdict = check.valid ? "Valid: signed by the Architect" : signed.by === "varga" ? "Rejected: not the Architect's signature" : "Rejected: the message was changed";

    return (
        <Figure
            n="6.1"
            title="Try to forge it"
            width="wide"
            controls={
                <>
                    <Control onClick={() => setSigned({ by: "varga", message: text })} active={signed.by === "varga"} tone="red">Varga signs it</Control>
                    <Control onClick={() => setSigned({ by: "architect", message: text })}>Architect signs it</Control>
                    <Control onClick={() => { setText(MESSAGE); setSigned({ by: "architect", message: MESSAGE }); }}>Reset</Control>
                </>
            }
            caption="The Insider always checks against the Architect's public key. Change one character and h changes, so the two sides stop matching. Varga can sign whatever she likes, but only with her own key."
        >
            <div className="flex flex-col gap-5">
                <label className="flex flex-col gap-2">
                    <span className={labelClass}>Message</span>
                    <input
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        maxLength={40}
                        spellCheck={false}
                        className="w-full max-w-md px-3 py-2 font-mono text-base lg:text-lg border-[1.5px] border-[#171717] outline-none focus:bg-[#f2f4f5]"
                    />
                </label>
                <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 font-mono text-xs lg:text-sm items-center">
                    <span className={labelClass}>Signature</span>
                    <span style={{ color: signed.by === "varga" ? color.red : color.ink }}>{fingerprint(toHex(signature))} · by {signed.by === "varga" ? "Varga" : "the Architect"}</span>
                    <span className={labelClass}>h</span>
                    <span>{fingerprint(bigHex(check.h))}</span>
                    <span className={labelClass}><TeX>{String.raw`S \cdot G`}</TeX></span>
                    <span>{fingerprint(toHex(check.lhs))}</span>
                    <span className={labelClass}><TeX>{String.raw`R + h \cdot P`}</TeX></span>
                    <span style={{ color: check.valid ? color.ink : color.red }}>{fingerprint(toHex(check.rhs))}</span>
                </div>
                <div className="text-base lg:text-lg" style={{ color: check.valid ? color.ink : color.red }}>
                    {check.valid ? "✓ " : "✗ "}{verdict}
                </div>
            </div>
        </Figure>
    );
};
