import { Stage, StageStep } from "../stage";
import { NonceIdea } from "./04-nonce-visual";
import { STEP, SboxVisual } from "./04-visual";

// Steps line up with STEP in 04-visual.tsx. Steps with figure: false run on into the next step's figure
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>The table has to follow three rules:</p>
                <ul className="list-disc pl-6 space-y-1">
                    <li>The Insider has to be able to undo it, so no two bytes can share a replacement.</li>
                    <li>A small change to the input should cause a big, unpredictable change to the output.</li>
                    <li>Anyone should be able to check how the table was made, so nobody has to trust its author.</li>
                </ul>
            </>
        ),
    },
    {
        kind: "body",
        content: <p>The easiest way to fill the table is to shuffle all 256 bytes and write down the order. Each byte gets its own replacement, so the Insider can undo it, and neighbours land far apart. But everyone else has to trust whoever did the shuffling. Their table could be weak by bad luck, or hide a back door that only they know about.</p>,
    },
    {
        kind: "body",
        content: <p>So build the table from a formula, one that anyone can rerun and check. Try multiplying by 3 and dropping anything past 8 bits. Each byte still gets its own replacement. But the plot is three straight lines, and neighbours stay neighbours: 56, 57 and 58 land on 02, 05 and 08.</p>,
    },
    {
        kind: "body",
        content: <p>We need a formula that bends numbers unevenly. Inverses do that. You know them from school: x · x⁻¹ = 1, so the inverse of 5 is ⅕. 1/x crowds big numbers together and flings small ones apart: 4 and 5 land on 0.25 and 0.2, while ½ and ¼ land on 2 and 4. A step that bends numbers this unevenly can&apos;t be regrouped the way XOR can.</p>,
    },
    {
        kind: "body",
        content: <p>AES builds its table from this idea in three steps: invert the byte, mix its bits, then XOR in a fixed byte, 63. For V, 56 inverts to 87, mixing turns 87 into d2, and XORing in 63 gives b1, the entry at row 5, column 6. AES runs all 256 bytes through these steps once and writes the results down as the table. The next steps go through each one.</p>,
    },
    {
        kind: "body",
        content: <p>Step one: invert. V is 86, and ¹⁄₈₆ = 0.0116… isn&apos;t a byte. So AES multiplies bytes its own way: long multiplication, adding the columns with XOR instead of carrying, then folding anything that spills past 8 bits back in with a fixed pattern. In that arithmetic 56 × 87 comes out to exactly 1, so 87 is the inverse of 56. To find it, try all 255 bytes. The table is built once, so that&apos;s fast enough. (Multiplying by a fixed byte is still linear here, 3 · (a ⊕ b) = 3a ⊕ 3b. Inverting isn&apos;t.)</p>,
    },
    {
        kind: "body",
        content: <p>Now replace each byte with its inverse. 56 becomes 87. 0 has no inverse, so it stays 0. 56, 57 and 58 land on 87, bf and 18. Plot all 256 and it looks as messy as the shuffle, but anyone can rebuild it. It passes all three rules.</p>,
    },
    {
        kind: "body",
        content: <p>Step two: mix the bits. Inversion on its own leaves tells. 0 and 1 stay exactly where they are, and every byte obeys one tidy rule, x · x⁻¹ = 1. Varga could write that rule down for every S-box in the cipher and try to solve the lot as one big system of equations. We want to keep the lopsidedness but bury the tidiness.</p>,
        figure: false,
    },
    {
        kind: "body",
        content: <p>So each output bit becomes the XOR of five bits of the inverse: its own, and the four to its right, wrapping round the end of the byte like a ring. Rotating a byte slides every bit along one place, wrapping the end round to the start. XOR the byte with itself rotated one, two, three and four places, and every column lines up exactly those five bits. For V, the inverse 87 becomes d2.</p>,
    },
    {
        kind: "body",
        content: <p>The number of bits has to be odd. With two, each output bit is a bit XOR its neighbour. In ff every bit is 1, so every column is 1 ⊕ 1 = 0 and ff becomes 00. But 00 becomes 00 too, so two bytes share an output. With two bits per column only 128 different outputs survive, and with four just 32. The Insider couldn&apos;t undo that, which breaks our first rule. An odd number never cancels completely, so all 256 survive.</p>,
    },
    {
        kind: "body",
        content: <p>Step three: the constant. Rotating and XORing can&apos;t move 00: rotate it any amount and it&apos;s still 00, and 0 ⊕ 0 is 0. Without help, 00 would still map to itself, and so, as it happens, would c5. XORing in one fixed byte, 63, shifts everything off the spot. Now 00 becomes 63, V comes out as b1, and no byte maps to itself, or to its exact opposite. Anyone can rebuild all 256 entries this way, and the best XOR pattern Varga can find in the table holds for only 4 inputs in 256.</p>,
    },
    {
        kind: "body",
        content: <p>Back to Varga&apos;s desk. Same two drawings, same key, but this time every byte goes through the S-box. She XORs the ciphertexts again. The drawings are gone, but a silhouette remains. Wherever both drawings had the same byte, mostly blank paper, the outputs still match and cancel. The key no longer cancels, but equal pieces of plan still come out equal.</p>,
    },
    {
        kind: "body",
        content: <p>So never encrypt two messages the same way. Alongside the key, each message gets a <span className="font-medium">nonce</span>, short for &ldquo;number used once&rdquo;: a number that is never used twice with the same key. It is public and travels in the clear next to the ciphertext. AES mixes it in with the key, so the same message sealed with a new nonce comes out completely different, and equal pieces of plan no longer line up for Varga to spot.</p>,
    },
    {
        kind: "body",
        content: <p>All of this assumes the Architect and the Insider already share a key. Sending it over the network would need encryption, and encryption needs the key.</p>,
        figure: false,
    },
];

// Chapter 04 · The S-box. The rules the table follows, three ways to fill it, AES's recipe run on one
// byte, each piece of the recipe, then the silhouette it still leaks and the nonce that hides it.
export const TheSBox = () => (
    <Stage steps={steps} label="The rules an S-box must follow, three ways to fill one, the AES S-box built step by step, and a nonce per message">
        {(active) => (active >= STEP.nonce ? <NonceIdea /> : <SboxVisual step={active} />)}
    </Stage>
);
