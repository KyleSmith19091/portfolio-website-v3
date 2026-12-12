import { VargaLine } from "../margin-note";
import { Stage, StageStep } from "../stage";
import { BOOK_MESSAGES, PadVisual, vByte } from "./03-visual";
import { BOOK_PAGES, bookUsage, pageBits } from "@/lib/crypto-math/otp";
import { PLAN_LINE } from "@/lib/crypto-math/plan-line";

const v = vByte();
const n = pageBits(PLAN_LINE.length);
const book = bookUsage(BOOK_MESSAGES);
const fmt = (x: number) => x.toLocaleString("en-GB");

// Steps line up with PAD in 03-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Say they had met once, before any of this, and swapped identical notebooks: page after page of random bits, made by flipping a coin.</p>
                <p className="text-[#70747d]">They never have, and that will matter later. For now, put page 1 under the plan, one random byte under each character.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>To lock a bit, look at the page bit under it. Where the page has a 1, flip the plan&apos;s bit. Where it has a 0, leave it alone.</p>
                <p className="text-[#70747d]">
                    That rule is XOR, exclusive or, written ⊕: the answer is 1 exactly when the two bits differ. V is {v.m}; under page byte {v.k} it becomes {v.c}, or {v.cHex} in hex.
                </p>
            </>
        ),
    },
    { kind: "statement", text: "Do that to every bit of the line and you have the one-time pad: plan ⊕ page = ciphertext." },
    {
        kind: "body",
        content: (
            <>
                <p>The Insider opens the same page and does exactly the same thing. A bit flipped twice is back where it started, so ciphertext ⊕ page gives the plan.</p>
                <p className="text-[#70747d]">Locking and unlocking are one operation. All it takes is the right page.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Try it on the first word. Click any bit of the message or the page and watch the ciphertext follow.</p>
                <p className="text-[#70747d]">Each ciphertext bit depends on one message bit and one page bit. If you can&apos;t see the page, a 1 could be a 1 left alone or a 0 flipped.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now sit in Varga&apos;s chair. She has the ciphertext and nothing else. Does the line say VAULT OPENS 02:10? There&apos;s a page that makes it say so.</p>
                <p className="text-[#70747d]">Does it say VAULT OPENS 04:45? There&apos;s a page for that too, and it looks every bit as random. Only one of them is in the notebook, and she can&apos;t see the notebook.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>That&apos;s no coincidence. Take any guess m of the same length and XOR both sides of c = m ⊕ k with it: out comes the one page that turns c into m.</p>
                <p className="text-[#70747d]">Every guess has exactly one page. MEET AT GALLERY 9 has one. So does every other line of {PLAN_LINE.length} characters.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Every page in the notebook was equally likely: one in 2<sup>{n}</sup>. So every possible plan is exactly as likely to have produced this ciphertext as any other.</p>
                <p className="text-[#70747d]">Seeing c doesn&apos;t move the odds of any plaintext at all. Claude Shannon proved this in 1949 and called it perfect secrecy.</p>
            </>
        ),
    },
    { kind: "statement", text: "Not hard to break. Impossible. No computer, however large, can recover what the ciphertext doesn't contain." },
    {
        kind: "body",
        content: (
            <>
                <p>So why doesn&apos;t everyone use it? Because every bit of message costs a bit of page, and a used page has to be burned.</p>
                <p className="text-[#70747d]">
                    The plan line takes {book[0].pages} page and the floor plan {book[1].pages}. One photo of the vault door would need {fmt(book[3].pages)}, and the notebook only has {BOOK_PAGES}.
                </p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Running low, the Insider does the tempting thing: the escape route goes out on the same page as the floor plan.</p>
                <p className="text-[#70747d]">Each ciphertext on its own is still perfect noise. Nothing looks wrong.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Varga doesn&apos;t need the page. She XORs the two ciphertexts together, and the page cancels itself out: c₁ ⊕ c₂ = m₁ ⊕ m₂.</p>
                <p className="text-[#70747d]">What&apos;s left is both drawings laid over each other. With text it takes a little longer, but guessed words peel two messages apart just the same.</p>
            </>
        ),
        note: <VargaLine>Recover two messages from one reused page.</VargaLine>,
    },
    {
        kind: "body",
        content: (
            <>
                <p>The one-time pad is perfect and almost useless. The page has to be as long as everything they will ever say, shared in advance, and never used twice.</p>
                <p className="text-[#70747d]">What the crew needs is the opposite: one short key, 32 bytes, stretched over the whole plan. How can one short key protect an entire plan?</p>
            </>
        ),
    },
];

// Chapter 03 · A perfect lock. Starts on chapter 02's last frame (the plan's bits over a page of random
// bits) and ends on the floor plan and one short key (→ chapter 04).
export const APerfectLock = () => (
    <Stage steps={steps} label="The one-time pad: the plan XORed with a page of random bits, a decoy page, the notebook running out, and two blueprints encrypted with the same page">
        {(active) => <PadVisual step={active} />}
    </Stage>
);
