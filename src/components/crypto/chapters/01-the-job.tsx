import { VargaLine } from "../margin-note";
import { Stage, StageStep } from "../stage";
import { JobVisual } from "./01-visual";

// Steps line up with JOB in 01-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "scene",
        time: "Thursday · 23:40",
        place: "Art Crime Unit",
        content: <p>Inspector Ines Varga has chased the Architect for six years. Tonight she has a warrant to tap the crew&apos;s network.</p>,
        note: <VargaLine>See every packet that crosses the network.</VargaLine>,
    },
    {
        kind: "body",
        content: (
            <>
                <p>Everything the crew sends travels as packets, across networks that belong to other people.</p>
                <p className="text-[#70747d]">So what happens if they simply talk?</p>
            </>
        ),
    },
    { kind: "statement", text: "The job is over before it starts. Varga doesn't need to be clever. She just needs to read." },
    {
        kind: "body",
        content: (
            <>
                <p className="text-[#70747d]">To talk safely, every message needs three guarantees.</p>
                <p><span className="font-medium">Confidentiality.</span> Only the recipient can read it. To Varga it&apos;s noise.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: <p><span className="font-medium">Integrity.</span> Nobody can change it on the way without being noticed. One altered digit in “02:10” sends the crew to an empty corridor.</p>,
    },
    {
        kind: "body",
        content: (
            <>
                <p><span className="font-medium">Authenticity.</span> The recipient knows who sent it. Otherwise Varga could simply pose as one of them.</p>
                <p className="text-[#70747d]">Cryptography is the study of how to provide all three.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>One uncomfortable fact first: Varga knows every method the crew could possibly use.</p>
                <p className="text-[#70747d]">
                    That&apos;s <span className="text-[#171717]">Kerckhoffs&apos;s principle</span>: a system should stay secure even if everything
                    about it, except the key, is public.
                </p>
            </>
        ),
    },
    { kind: "statement", text: "Methods leak. Keys can be replaced in a millisecond. So all of their safety has to live in a few bytes of key." },
    {
        kind: "scene",
        time: "Three weeks later",
        place: "Evidence room B",
        content: (
            <>
                <p>The painting is gone. All three are in custody.</p>
                <p>On a shelf sits a burner phone with one message Varga has never been able to read.</p>
            </>
        ),
    },
    { kind: "statement", text: "Varga never read a single one of their messages. She caught them anyway." },
    {
        kind: "body",
        content: (
            <>
                <p>By the end, you&apos;ll know how, and you&apos;ll be able to open Exhibit 7 yourself.</p>
                <p className="text-[#70747d]">But first, the most basic question of all: what does a message look like to a machine?</p>
            </>
        ),
    },
];

// Chapter 01 · The Job. Picks up from the museum hero as a single pinned stage.
export const TheJob = () => (
    <Stage steps={steps} label="The crew's messages, from the wiretap to Exhibit 7">
        {(active) => <JobVisual step={active} />}
    </Stage>
);
