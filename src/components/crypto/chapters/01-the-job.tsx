import { Stage, StageStep } from "../stage";
import { JobVisual } from "./01-visual";

// Steps line up with JOB in 01-visual.tsx: one step per state of the visual
const steps: StageStep[] = [
    {
        kind: "scene",
        time: "Thursday · 23:40",
        place: "Art Crime Unit",
        content: <p>Inspector Ines Varga has chased the Architect for six years. Tonight she has a warrant to tap the crew&apos;s devices.</p>,
        figure: false,
    },
    {
        kind: "body",
        content: (
            <>
                <p>Everything the crew sends travels as packets, across networks that belong to other people.</p>
            </>
        ),
        figure: false,
    },
    { kind: "body", content: <p>If they send the plan as it is, Varga reads it and the job is over before it starts.</p> },
    {
        kind: "body",
        content: (
            <>
                <p>To talk safely, every message needs three guarantees:</p>
                <ul className="list-disc pl-6 space-y-1">
                    <li><span className="font-medium">Confidentiality.</span> Only the recipient can read it. To Varga it&apos;s noise.</li>
                    <li><span className="font-medium">Integrity.</span> Nobody can change it on the way without being noticed. One altered digit in “02:10” sends the crew to an empty corridor.</li>
                    <li><span className="font-medium">Authenticity.</span> The recipient knows who sent it. Otherwise Varga could simply pose as one of them.</li>
                </ul>
                <p>Cryptography is the study of how to provide all three.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>However, Varga knows the methods the crew will use to communicate.
                    That&apos;s <span className="font-medium">Kerckhoffs&apos;s principle</span>: a system should stay secure even if everything
                    about it, except the key, is public.
                </p>
            </>
        ),
    },
];

// Chapter 01 · The Job. Picks up from the museum hero.
export const TheJob = () => (
    <Stage steps={steps} label="The crew's messages on the wiretap, then one message gaining the three guarantees">
        {(active) => <JobVisual step={active} />}
    </Stage>
);
