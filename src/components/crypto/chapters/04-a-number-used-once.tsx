import { Stage, StageStep } from "../stage";
import { NonceVisual } from "./04-visual";

// Steps line up with STEP in 04-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Look again at what Varga is left with. With one fixed key, the S-box always turns the same byte into the same byte. The Insider needs that to decrypt, but it also means Varga can see wherever two messages agree.</p>
                <p className="text-[#70747d]">This isn&apos;t a flaw in our S-box. Any lock that always turns the same input into the same output does it, even the full AES.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>So never encrypt two messages the same way. Handing out a fresh secret key for every message is impractical, but we can mix one extra ingredient into each: a number that&apos;s never used twice.</p>
                <p className="text-[#70747d]">It&apos;s called a <span className="font-medium text-[#171717]">nonce</span>, short for &ldquo;number used once&rdquo;. Same key, new nonce, and the same message comes out completely different.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The nonce isn&apos;t a secret. It travels in the clear, right next to the ciphertext, and Varga reads it like everyone else.</p>
                <p className="text-[#70747d]">The Insider needs it to decrypt. The secrecy comes from the key; the nonce only guarantees that no two messages are ever sealed the same way.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Here&apos;s how AES uses it, and it&apos;s a surprise: AES never touches the message. It encrypts the nonce followed by a counter, 0, 1, 2…, and each result is 16 bytes of noise.</p>
                <p className="text-[#70747d]">Laid end to end, they make a <span className="font-medium text-[#171717]">keystream</span> as long as the message. This is called counter mode, or CTR.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>So how do you pick a number that&apos;s never used twice? Either count, message 1, 2, 3…, or pick 12 bytes at random.</p>
                <p className="text-[#70747d]">12 random bytes allow 2⁹⁶ nonces, about 79 billion billion billion. As long as one key seals no more than a few billion messages, a repeat is vanishingly unlikely.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>If a nonce does repeat, both messages get the same keystream. XOR the two ciphertexts and it cancels out.</p>
                <p className="text-[#70747d]">Varga is back to both drawings on top of each other.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The counter does the same job inside one message. Every 16-byte block gets its own number.</p>
                <p className="text-[#70747d]">Without it, every block would reuse the same 16 bytes of keystream. A row of our drawing is exactly 16 bytes, so the floor plan shows through.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>This is the foundation of how real, modern cryptography standards work, like AES. AES is the cipher that encrypts most traffic on the internet.</p>
                <p className="text-[#70747d]">When you visit a site with https://, it&apos;s using AES. Sending messages on Signal or WhatsApp? Also AES!</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The challenge is, how do two parties send each other the key in the first place?</p>
                <p className="text-[#70747d]">We can&apos;t use AES unless we have a matching key, but we can&apos;t send the matching key without first having encryption!</p>
            </>
        ),
    },
];

// Chapter 04 · A number used once. The fix for chapter 03's silhouette: a public nonce per message,
// and counter mode turning (key, nonce, counter) into a fresh keystream.
export const ANumberUsedOnce = () => (
    <Stage steps={steps} label="A nonce makes every message's keystream different: AES in counter mode, and what happens when a nonce is reused">
        {(active) => <NonceVisual step={active} />}
    </Stage>
);
