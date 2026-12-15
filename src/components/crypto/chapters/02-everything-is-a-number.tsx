import { Stage, StageStep } from "../stage";
import { LineVisual } from "./02-visual";

// Steps line up with LINE in 02-visual.tsx: one step per state of the visual
const steps: StageStep[] = [
    {
        kind: "scene",
        time: "Two weeks earlier",
        place: "A rented room",
        content: (
            <>
                <p>The Architect types the first line of the plan. To us it&apos;s three words. To the laptop it is about to become a row of numbers.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>First, every character becomes a number. Computers share one enormous table, Unicode, that numbers every character there is: V is 86, A is 65, a space is 32. UTF-8 is the rule for writing those numbers as bytes. Plain letters and digits take one byte each; é takes two, an emoji four.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now the plan is numbers. But Varga has the same table we do, so numbers alone hide nothing. Cryptographers call the readable message the <span className="font-medium">plaintext</span>. What we need is a way to turn it into <span className="font-medium">ciphertext</span>: numbers that look like noise to anyone without the secret. To get there we need a way to mix the plan&apos;s data with a secret, one bit at a time. The simplest way to do that is <span className="font-medium">XOR</span>, written ⊕.</p>
            </>
        ),
        figure: false,
    },
    {
        kind: "body",
        content: (
            <>
                <p>Take one bit of the plan and one bit of a key. If they differ, the result is 1. If they match, it&apos;s 0.</p>
            </>
        ),
    },
];

// Chapter 02 · Everything is a number. Opens on the Architect typing one line of the plan.
export const EverythingIsANumber = () => (
    <Stage steps={steps} label="One line of the plan, VAULT OPENS 02:10, turned into one number per character, then the XOR operation bit by bit">
        {(active) => <LineVisual step={active} />}
    </Stage>
);
