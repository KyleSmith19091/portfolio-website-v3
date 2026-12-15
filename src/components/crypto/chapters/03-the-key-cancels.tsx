import TeX from "../../math";
import { Stage, StageStep } from "../stage";
import { CancelVisual } from "./03-visual";

// Steps line up with STEP in 03-visual.tsx. Steps with figure: false run on into the next step's figure
const steps: StageStep[] = [
    {
        kind: "body",
        content: <p>AES, the cipher that encrypts most of the internet, starts every round by XORing the key into the data. So try the simplest version. XOR the Architect&apos;s floor plan with a random key as long as the drawing, and out comes noise.</p>,
        figure: false,
    },
    {
        kind: "scene",
        time: "Two weeks earlier",
        place: "A rented room",
        content: <p>The Architect sends a second drawing: the Driver&apos;s escape route. Same key. Why make a new one?</p>,
        figure: false,
    },
    {
        kind: "body",
        content: <p>Varga intercepts both. Each one on its own is noise: without the key, every bit could have been a 0 or a 1. But both were sealed with the same key, so she XORs them together. Each ciphertext is its drawing XOR the key, and any bit XORed with itself is 0, so the two copies of the key cancel out. What&apos;s left is the two drawings laid over each other, and Varga never had to learn the key.</p>,
    },
    {
        kind: "body",
        content: <p>The key cancels because XOR is too well behaved. It&apos;s a kind of addition: it can be regrouped, and anything added to itself vanishes. Steps like that are called <span className="font-medium">linear</span>. Stacking more of them doesn&apos;t help. However many linear steps and keys we pile up, the keys collapse into one that still sits beside the message, ready to cancel.</p>,
        figure: false,
    },
    {
        kind: "body",
        content: (
            <>
                <p>What we need is a <span className="font-medium">non-linear</span> step, one where scrambling a ⊕ b has nothing to do with scrambling a and b separately. And it has to come after the key goes in, so the key gets tangled up with the message instead of sitting beside it. The simplest non-linear step is a lookup table. List all 256 possible bytes and give each one a replacement. That table is a <span className="font-medium">substitution box</span>, or S-box. Reading it is like reading a map grid. V is 56 in hex, so go to row 5, column 6: b1. The cipher now XORs in the key, then looks every byte up in the table: c = S(m ⊕ k).</p>
                <TeX display>{String.raw`\begin{aligned}
                    \text{XOR only:}\quad c_1 \oplus c_2 &= (m_1 \oplus k) \oplus (m_2 \oplus k) = m_1 \oplus m_2 \\
                    \text{with the S-box:}\quad c_1 \oplus c_2 &= S(m_1 \oplus k) \oplus S(m_2 \oplus k)
                \end{aligned}`}</TeX>
                <p>The key is mixed into each message before the lookup, so each k is locked inside its own S-box lookup and there is no k ⊕ k left to cancel.</p>
            </>
        ),
    },
];

// Chapter 03 · The key cancels out. Two drawings under one key, the key cancelling, and why that
// calls for a non-linear step: the S-box, read as a lookup table. Chapter 04 builds the table.
export const TheKeyCancels = () => (
    <Stage steps={steps} label="Two drawings encrypted with the same key, the key cancelling out when the ciphertexts are XORed, and the S-box lookup table that stops it">
        {(active) => <CancelVisual step={active} />}
    </Stage>
);
