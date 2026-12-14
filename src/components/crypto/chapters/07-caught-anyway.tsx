import { PrisonFinale } from "../museum/prison-finale";
import { Stage, StageStep } from "../stage";
import { AssembleVisual, RecapVisual } from "./07-visual";

// Each stage's steps line up with its step constants in 07-visual.tsx (ASSEMBLE, RECAP)

const assembleSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Here&apos;s the whole thing, in the order the crew used it.</p>
                <p className="text-[#70747d]">Ahead of time, each of them makes an Ed25519 signing key and hands over the public half in person.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Before talking, each makes a fresh X25519 key pair, signs the public half, and sends it. Each checks the other&apos;s signature.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Both work out the same shared secret, and hash it into a 32-byte AES key.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Every message is sealed with AES and a fresh nonce, which travels with it.</p>
                <p className="text-[#70747d]">The GCM part adds a 16-byte tag that only the key can produce. Change one byte on the way and the message is rejected.</p>
            </>
        ),
    },
];

const recapSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Each piece does one job. Together they give the three guarantees from the start: nobody else can read it, nobody can change it, and you know who sent it.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Your browser does the same every time you visit an https:// site. X25519 to agree a key, a signature to prove the site is real, AES-GCM for everything after.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>But encryption only hides what is said. It doesn&apos;t hide who is talking to whom, when, or from where.</p>
                <p className="text-[#70747d]">That was enough for Varga. Three phones beside the museum, messaging only each other minutes after the vault opened.</p>
            </>
        ),
    },
];

// Chapter 07 · Caught anyway. The whole protocol with the crew's real values, what each piece gives you,
// what encryption doesn't hide, and the prison ending.
export const CaughtAnyway = () => (
    <>
        <Stage steps={assembleSteps} label="The crew's whole protocol: signing keys, a signed X25519 exchange, a hashed key, and AES-GCM">
            {(active) => <AssembleVisual step={active} />}
        </Stage>
        <Stage steps={recapSteps} label="What each piece of cryptography gave the crew, and what it doesn't hide">
            {(active) => <RecapVisual step={active} />}
        </Stage>
        <PrisonFinale />
    </>
);
