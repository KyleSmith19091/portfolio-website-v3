import { Stage, StageStep } from "../stage";
import { CancelVisual } from "./03-visual";

// Steps line up with STEP in 03-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>XOR is more than a warm-up. It&apos;s the first move of AES, the cipher sealing Exhibit 7: every round begins by XORing the key into the data.</p>
                <p className="text-[#70747d]">So try the simplest version. XOR the Architect&apos;s floor plan with a random key as long as the drawing, and out comes noise.</p>
            </>
        ),
    },
    {
        kind: "scene",
        time: "Two weeks earlier",
        place: "A rented room",
        content: (
            <>
                <p>The Architect sends a second drawing: the Driver&apos;s escape route.</p>
                <p>Same key. Why make a new one?</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Varga intercepts both. Each one on its own is noise: every bit could have been a 0 or a 1, just as XOR promised.</p>
                <p className="text-[#70747d]">But she has two of them, sealed with the same key. So she XORs them together.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Write out what she just computed. Each ciphertext is its drawing XOR the key, and XOR doesn&apos;t care about order, so the two copies of the key end up side by side.</p>
                <p className="text-[#70747d]">Any bit XORed with itself is 0, so k ⊕ k is all zeros. What&apos;s left is the two drawings, laid over each other.</p>
            </>
        ),
    },
    { kind: "statement", text: "The key cancels itself out. Varga never learns it, and she doesn't need to." },
    {
        kind: "body",
        content: (
            <>
                <p>The key cancels because XOR is too well behaved. It&apos;s a kind of addition: it can be regrouped, and anything added to itself vanishes. Steps like that are called <span className="font-medium">linear</span>.</p>
                <p className="text-[#70747d]">Stacking more of them doesn&apos;t help. However many linear steps and keys we pile up, the keys collapse into one that still sits beside the message, ready to cancel.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>What we need is a <span className="font-medium">non-linear</span> step, one where scrambling a ⊕ b has nothing to do with scrambling a and b separately. And it has to come after the key goes in, so the key gets tangled up with the message instead of sitting beside it.</p>
                <p className="text-[#70747d]">The simplest non-linear step is a lookup table. List all 256 possible bytes and give each one a replacement. That table is a <span className="font-medium text-[#171717]">substitution box</span>, or S-box.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Reading it is like reading a map grid. V is 56 in hex, so go to row 5, column 6: b1.</p>
                <p className="text-[#70747d]">The cipher now XORs in the key, then looks every byte up in the table: c = S(m ⊕ k).</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Does it stop Varga&apos;s trick? Test the rule on two letters, V and A. If the table were linear, S(56 ⊕ 41) would equal S(56) ⊕ S(41).</p>
                <p className="text-[#70747d]">One side gives f0, the other 32. So when Varga XORs two ciphertexts, there&apos;s no k ⊕ k left to cancel.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Not just any table will do, though. First, the Insider has to be able to undo it, so no two bytes can share a replacement.</p>
                <p className="text-[#70747d]">Each of the 256 outputs appears exactly once. Read the table backwards and b1 leads straight back to 56.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Second, a small change in should cause a big, unpredictable change out. With XOR alone, flip one bit of the plan and the same bit of the ciphertext flips. Varga can watch it happen.</p>
                <p className="text-[#70747d]">Through the S-box, 56 → 57 flips five of the eight output bits. On average a one-bit change flips about half of them, with no pattern to which.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Third, nobody should have to trust the table. One filled in by hand could be weak by bad luck, or hide a back door only its author knows about.</p>
                <p className="text-[#70747d]">So AES builds its table from two steps of public maths that anyone can check: invert, then mix the bits.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Step one: invert. You know inverses from school: x · x⁻¹ = 1, so the inverse of 5 is ⅕. Why invert? Because 1/x is lopsided.</p>
                <p className="text-[#70747d]">It crowds big numbers together and flings small ones apart: 4 and 5 land on 0.25 and 0.2, while ½ and ¼ land on 2 and 4. A step that bends numbers this unevenly can&apos;t be regrouped the way XOR can.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>But V is 86, and ¹⁄₈₆ = 0.0116… isn&apos;t a byte. So AES multiplies bytes its own way: long multiplication, adding the columns with XOR instead of carrying, then folding anything that spills past 8 bits back in with a fixed pattern.</p>
                <p className="text-[#70747d]">In that arithmetic 56 × 87 comes out to exactly 1, so 87 is the inverse of 56. To find it, just try all 255 bytes: the table is built once, so that&apos;s plenty fast. (Multiplying by a fixed byte is still linear here, 3 · (a ⊕ b) = 3a ⊕ 3b. Inverting isn&apos;t.)</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now apply it: replace each byte with its inverse. 56 becomes 87. 0 has no inverse, so it just stays 0.</p>
                <p className="text-[#70747d]">Look at where neighbours end up. 56, 57 and 58 land on 87, bf and 18. Plot all 256 and there&apos;s no pattern to see.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Step two: mix the bits. Inversion on its own leaves tells. 0 and 1 stay exactly where they are, and every byte obeys one tidy rule, x · x⁻¹ = 1.</p>
                <p className="text-[#70747d]">Varga could write that rule down for every S-box in the cipher and try to solve the lot as one big system of equations. We want to keep the lopsidedness but bury the tidiness.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>So each output bit becomes the XOR of five bits of the inverse: its own, and the four to its right, wrapping round the end of the byte like a ring.</p>
                <p className="text-[#70747d]">Rotating a byte slides every bit along one place, wrapping the end round to the start. XOR the byte with itself rotated one, two, three and four places, and every column lines up exactly those five bits. For V, the inverse 87 becomes d2.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Why five bits, and not two or four? Try an even number. With two, each output bit is a bit XOR its neighbour. In ff every bit is 1, so every column is 1 ⊕ 1 = 0 and ff becomes 00. But 00 becomes 00 too, so two bytes share an output.</p>
                <p className="text-[#70747d]">With two bits per column only 128 different outputs survive, and with four just 32. The Insider couldn&apos;t undo that, which breaks our first rule. An odd number never cancels completely, so all 256 survive.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Last, the constant. Rotating and XORing can&apos;t move 00: rotate it any amount and it&apos;s still 00, and 0 ⊕ 0 is 0. Without help, 00 would still map to itself, and so, as it happens, would c5.</p>
                <p className="text-[#70747d]">XORing in one fixed byte, 63, shifts everything off the spot. Now 00 becomes 63, V comes out as b1, and no byte maps to itself, or to its exact opposite.</p>
            </>
        ),
    },
    { kind: "statement", text: "Invert, then mix: 256 entries that anyone can rebuild. The best XOR pattern Varga can find in the table holds for just 4 inputs in 256." },
    {
        kind: "body",
        content: (
            <>
                <p>Back to Varga&apos;s desk. Same two drawings, same key, but this time every byte goes through the S-box. She XORs the ciphertexts again.</p>
                <p className="text-[#70747d]">The drawings are gone, but a silhouette remains. Wherever both drawings had the same byte, mostly blank paper, the outputs still match and cancel. The key no longer cancels, but equal pieces of plan still come out equal. How do we hide even that?</p>
            </>
        ),
    },
];

// Chapter 03 · The key cancels out. Two drawings under one key, the key cancelling, and the S-box
// built up step by step as the non-linear fix.
export const TheKeyCancels = () => (
    <Stage steps={steps} label="Two drawings encrypted with the same key, the key cancelling out when the ciphertexts are XORed, and the AES S-box built step by step">
        {(active) => <CancelVisual step={active} />}
    </Stage>
);
