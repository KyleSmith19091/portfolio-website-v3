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
                <p>Programmers write bytes in hexadecimal, base 16: the digits 0 to 9, then a to f for ten to fifteen. Any byte fits in exactly two hex digits.</p>
                <p className="text-[#70747d]">86 is five sixteens and six, so V is 56.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Each hex digit stands for exactly four bits, which is why programmers like it. 5 is 0101 and 6 is 0110, so V is 01010110.</p>
                <p className="text-[#70747d]">Seventeen characters, seventeen bytes, 136 bits.</p>
            </>
        ),
    },
    { kind: "statement", text: "Line the bytes up and the plan is a single number, forty-one digits long. Every cipher is arithmetic on numbers like this one." },
    {
        kind: "body",
        content: (
            <>
                <p>Cryptographers call the readable message the <span className="font-medium">plaintext</span>.</p>
                <p className="text-[#70747d]">It doesn&apos;t have to be text. A photo, a floor plan or a voice note is bytes too, and so is a number.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>A <span className="font-medium">cipher</span> is a recipe that turns plaintext into <span className="font-medium">ciphertext</span>: bytes that look like noise. This one is AES, which we&apos;ll take apart later.</p>
                <p className="text-[#70747d]">By Kerckhoffs&apos;s principle, Varga knows the recipe too.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>What she doesn&apos;t have is the <span className="font-medium">key</span>: the secret number the recipe mixes in. Only the Architect and the Insider hold it.</p>
                <p className="text-[#70747d]">Run the same cipher with any other key and the line comes out as nonsense.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Underneath, every cipher in this story is a way of mixing a message&apos;s bits with a key&apos;s bits, so that without the key the result is noise.</p>
                <p className="text-[#70747d]">So start with the simplest mixing there is. Suppose the Architect and the Insider shared a book of random pages…</p>
            </>
        ),
    },
];

// Chapter 02 · Everything is a number. Starts on chapter 01's last frame (Exhibit 7's first byte)
// and zooms out to one line of the plan.
export const EverythingIsANumber = () => (
    <Stage steps={steps} label="One line of the plan, VAULT OPENS 02:10, taken apart into bytes, hex and bits, then encrypted">
        {(active) => <LineVisual step={active} />}
    </Stage>
);
