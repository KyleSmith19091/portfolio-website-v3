import { PrisonFinale } from "../museum/prison-finale";
import { Stage, StageStep } from "../stage";
import { WholeProtocol } from "./07-visual";

// One explanation of the whole protocol with its figure, then the ending as text
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <p>
                Here&apos;s the whole protocol, in the order the crew used it. Ahead of time, each of them makes an Ed25519 signing key and hands
                over the public half in person. Before talking, each makes a fresh X25519 key pair, signs the public half and sends it, and each
                checks the other&apos;s signature. Both work out the same shared secret and hash it into a 32-byte AES key. They seal every
                message with AES-GCM and a fresh nonce, which travels with it. GCM adds a 16-byte tag that only someone with the key can produce,
                so if Varga changes one byte on the way, the recipient rejects the message. Together this gives the three guarantees from the
                start: nobody else can read a message, nobody can change it unnoticed, and the recipient knows who sent it.
            </p>
        ),
    },
    {
        kind: "body",
        content: (
            <p>
                Your browser does the same every time you visit an https:// site: X25519 to agree a key, a signature to prove the site is real,
                and AES-GCM for everything after. Encryption hides what is said. Who talks to whom, when and from where stays visible. That was
                enough for Varga: three phones near the museum had messaged only each other, minutes after the vault opened.
            </p>
        ),
        figure: false,
    },
];

// Chapter 07 · Caught anyway. The whole protocol with the crew's real values, what encryption doesn't hide,
// and the prison ending.
export const CaughtAnyway = () => (
    <>
        <Stage steps={steps} label="The crew's whole protocol: signing keys, a signed X25519 exchange, a hashed key, and AES-GCM">
            {() => <WholeProtocol />}
        </Stage>
        <PrisonFinale />
    </>
);
