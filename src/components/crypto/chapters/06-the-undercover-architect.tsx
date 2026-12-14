import { ForgeSignature } from "../figures/forge-signature";
import { Stage, StageStep } from "../stage";
import { AttackVisual, CheckVisual, EndVisual, KeysVisual, SignVisual } from "./06-visual";

// Each stage's steps line up with its step constants in 06-visual.tsx (ATTACK, KEYS, SIGN, CHECK, END)

const attackSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Varga doesn&apos;t need to break anything. She can sit in the middle.</p>
                <p className="text-[#70747d]">When the Architect sends A, she stops it and sends the Insider her own public number instead. She does the same with B on the way back.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now the Architect shares a key with Varga, and so does the Insider. Every message is decrypted, read, re-encrypted and passed on.</p>
                <p className="text-[#70747d]">Neither of them can tell.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The fix is a <span className="font-medium">signature</span>: something only the Architect can make, but anyone can check.</p>
            </>
        ),
    },
];

const keySteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>The Architect makes one more key pair, just for signing. The secret half never leaves the Architect.</p>
                <p className="text-[#70747d]">The public half has to reach the Insider somewhere Varga can&apos;t tamper with it. It only has to happen once. Here, it&apos;s printed in an auction catalogue.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Signatures need one more tool: a <span className="font-medium">hash</span>. It turns any message into a fixed-size fingerprint, 64 bytes for SHA-512.</p>
                <p className="text-[#70747d]">Change one character and about half the bits change. And there&apos;s no way to work backwards from the fingerprint to the message.</p>
            </>
        ),
    },
];

const signSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>An Ed25519 signing key works like an X25519 key: a secret number s, and a public point P = s · G on a curve.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>To sign a message, the Architect first makes a one-time number r, and the point R = r · G.</p>
                <p className="text-[#70747d]">r is a hash of the secret key and the message, so a new message always gets a new r.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Then hash R, P and the message together into a number h, and work out S = r + h × s.</p>
                <p className="text-[#70747d]">The signature is R and S, 64 bytes in all.</p>
            </>
        ),
    },
];

const checkSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>The Insider checks one equation: S · G = R + h · P.</p>
                <p className="text-[#70747d]">They have R and S from the signature, P from the catalogue, and the message, so they can work out both sides. They never need s.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>It works because S was built from r and s, and multiplying by G keeps that sum intact.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Change the message and h changes, so the two sides no longer match.</p>
                <p className="text-[#70747d]">And Varga can&apos;t work out a new S for her message without s.</p>
            </>
        ),
    },
];

const endSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>So the Architect signs A before sending it. Varga can still swap in her own number, but she can&apos;t sign it as the Architect, and the Insider rejects it.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>That&apos;s every piece the crew needs. Time to put them together.</p>
            </>
        ),
    },
];

// Chapter 06 · The undercover Architect. Varga in the middle, signatures, Ed25519 signing and checking
// (with a figure to try forging), then the signed exchange.
export const TheUndercoverArchitect = () => (
    <>
        <Stage steps={attackSteps} label="Varga in the middle of the key exchange, swapping public numbers">
            {(active) => <AttackVisual step={active} />}
        </Stage>
        <Stage steps={keySteps} label="The Architect's public signing key, printed in an auction catalogue, and what a hash is">
            {(active) => <KeysVisual step={active} />}
        </Stage>
        <Stage steps={signSteps} label="Signing a message with Ed25519, step by step">
            {(active) => <SignVisual step={active} />}
        </Stage>
        <Stage steps={checkSteps} label="Checking an Ed25519 signature">
            {(active) => <CheckVisual step={active} />}
        </Stage>
        <ForgeSignature />
        <Stage steps={endSteps} label="The signed key exchange">
            {(active) => <EndVisual step={active} />}
        </Stage>
    </>
);
