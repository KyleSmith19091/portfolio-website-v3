import { Stage, StageStep } from "../stage";
import { LineVisual } from "./02-visual";

// Steps line up with LINE in 02-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Look closer at that first byte. Eight bits, each a 0 or a 1: eight tiny switches.</p>
                <p className="text-[#70747d]">Read as a number it&apos;s 215. Written in hex, d7. That is all a machine ever stores, for Exhibit 7 and for everything else.</p>
            </>
        ),
    },
    {
        kind: "scene",
        time: "Two weeks earlier",
        place: "A rented room",
        content: (
            <>
                <p>The Architect types the first line of the plan.</p>
                <p>To us it&apos;s three words. To the laptop it is about to become a row of numbers.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>First, every character becomes a number. Computers share one enormous table, Unicode, that numbers every character there is: V is 86, A is 65, a space is 32.</p>
                <p className="text-[#70747d]">UTF-8 is the rule for writing those numbers as bytes. Plain letters and digits take one byte each; é takes two, an emoji four.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now the plan is numbers. But Varga has the same table we do, so numbers alone hide nothing.</p>
                <p className="text-[#70747d]">Cryptographers call the readable message the <span className="font-medium text-[#171717]">plaintext</span>. What we need is a way to turn it into <span className="font-medium text-[#171717]">ciphertext</span>: numbers that look like noise to anyone without the secret.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>To get there we need a way to mix the plan&apos;s data with a secret, one bit at a time. The simplest mixing there is is <span className="font-medium">XOR</span>, written ⊕.</p>
                <p className="text-[#70747d]">Take one bit of the plan and one bit of a key. If they differ, the result is 1. If they match, it&apos;s 0.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Why XOR? Look at what each result tells Varga. A 1 could be 0 ⊕ 1 or 1 ⊕ 0. A 0 could be 0 ⊕ 0 or 1 ⊕ 1.</p>
                <p className="text-[#70747d]">Without the key bit, both readings are equally likely, so the result shows no pattern. Not every operation is this discreet: with OR, a 0 can only come from 0 and 0, which hands Varga the plan&apos;s bit.</p>
            </>
        ),
    },
];

// Chapter 02 · Everything is a number. Starts on chapter 01's last frame (Exhibit 7's first byte)
// and zooms out to one line of the plan.
export const EverythingIsANumber = () => (
    <Stage steps={steps} label="One line of the plan, VAULT OPENS 02:10, turned into one number per character, then the XOR operation bit by bit">
        {(active) => <LineVisual step={active} />}
    </Stage>
);
