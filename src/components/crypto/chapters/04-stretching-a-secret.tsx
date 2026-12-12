import { VargaLine } from "../margin-note";
import { Stage, StageStep } from "../stage";
import { AesVisual } from "./04-visual";
import { ROUND_KEYS, distinctBlocks, floorPlanImage } from "@/lib/crypto-math/aes-demo";

const img = floorPlanImage();
const fmt = (x: number) => x.toLocaleString("en-GB");
const distinct = distinctBlocks(img.pixels);

// Steps line up with AES in 04-visual.tsx: one step per state of the pinned visual
const steps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>The answer is the cipher the crew is already running, along with nearly everyone else: AES, the Advanced Encryption Standard.</p>
                <p className="text-[#70747d]">
                    It won a five-year public contest in 2001. Its designers, the Belgian cryptographers Joan Daemen and Vincent Rijmen, published every detail. The only secret is the key: 16, 24 or 32 bytes. The crew&apos;s is 32.
                </p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>AES never sees a whole plan. It takes 16 bytes at a time, a block, and writes them column by column into a 4 × 4 grid called the state.</p>
                <p className="text-[#70747d]">The plan line&apos;s first block is VAULT OPENS 02:1. The final 0 waits for the next one.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The first move is an old friend: XOR the state with 16 bytes of key. It&apos;s the one-time pad, with the key standing in for the page.</p>
                <p className="text-[#70747d]">On its own it would be the two-time pad all over again, the same 16 bytes on every block. The next three moves are there so it isn&apos;t. Hover any byte to follow it.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>SubBytes swaps every byte for another from a fixed table of 256 entries, the S-box. Hover a byte to look it up.</p>
                <p className="text-[#70747d]">
                    The table is public, but no combination of XORs can reproduce it. It&apos;s built by inverting each byte in GF(2⁸), a number system of 256 elements, then shuffling the bits. Without it, AES would be a stack of XORs, solvable like a school equation.
                </p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>ShiftRows slides row r of the grid r places to the left.</p>
                <p className="text-[#70747d]">It changes no byte. It moves them so that every column now holds one byte from each of the old columns, ready for the next step.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>MixColumns blends each column: every output byte is a sum of all four bytes in its column, each multiplied by 1, 2 or 3. Hover a byte on the right to see its recipe.</p>
                <p className="text-[#70747d]">
                    The arithmetic is GF(2⁸) again. Adding is XOR. Doubling is a shift left, plus an XOR with 1b whenever a bit falls off the top. Change one byte and its whole column changes.
                </p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Then key again. A key schedule stretches the 32-byte key into {ROUND_KEYS.length} round keys, a fresh 16 bytes for every round.</p>
                <p className="text-[#70747d]">SubBytes, ShiftRows, MixColumns, AddRoundKey: that&apos;s one round.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>With a 32-byte key, AES does it fourteen times. (The last round skips MixColumns.) Scrub through and watch VAULT OPENS 02:1 dissolve.</p>
                <p className="text-[#70747d]">To decrypt, the Insider runs every move backwards, with the same round keys in reverse order.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now change a single bit: the V becomes a W. After one round a column differs. After two, nearly every byte does. At the end about half of the 128 bits have flipped, as if the blocks were unrelated.</p>
                <p className="text-[#70747d]">
                    Shannon, again, named the two ingredients: confusion (SubBytes) and diffusion (ShiftRows and MixColumns). Twenty-five years on, nobody can undo them much faster than by trying all 2<sup>256</sup> keys.
                </p>
            </>
        ),
    },
    { kind: "statement", text: "But AES is a function. The same key and the same block always give the same ciphertext." },
    {
        kind: "body",
        content: (
            <>
                <p>The Insider&apos;s scan of the floor plan is an ordinary image: four bytes per pixel, {fmt(img.pixels.length)} bytes, {fmt(img.blocks)} blocks. The simplest way to encrypt it is block by block, each on its own. That&apos;s called ECB.</p>
                <p className="text-[#70747d]">
                    But a floor plan is mostly white paper. Of those {fmt(img.blocks)} blocks only {distinct} are different, and ECB gives each kind its own ciphertext everywhere it appears.
                </p>
            </>
        ),
    },
    {
        kind: "scene",
        time: "Nine days earlier",
        place: "Art Crime Unit",
        content: (
            <>
                <p>An attachment crosses the tap. Varga can&apos;t read a byte of it, so on a hunch she draws the bytes as pixels and paints the commonest block white.</p>
                <p>Out of the static, a building looks back at her. She doesn&apos;t know which one. Yet.</p>
            </>
        ),
        note: <VargaLine>Spot patterns that leak through a weak cipher.</VargaLine>,
    },
    {
        kind: "body",
        content: (
            <>
                <p>The fix is to never feed AES the plan at all. Encrypt a counter instead: a nonce (a number used once) joined to 0, 1, 2, and so on. Out comes a stream of bytes that looks as random as a notebook page, as long as you like.</p>
                <p className="text-[#70747d]">Then XOR it with the plan, exactly as in the one-time pad. This is counter mode, CTR: a pad whose pages grow from a 32-byte key.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Now the scan is noise all the way through. No block repeats, because no counter does.</p>
                <p className="text-[#70747d]">
                    It&apos;s also what the cipher box in the rented room did: VAULT OPENS 02:10 was AES-256 in CTR mode all along. One rule survives from the notebook: never reuse a key and nonce together, or the same page comes out twice.
                </p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The Driver&apos;s instructions go out the same way: EXIT NORTH, XORed with a page only the crew can grow.</p>
                <p className="text-[#70747d]">Varga can&apos;t read a word of it. But in CTR, as in the pad, every ciphertext bit sits right on top of one plan bit. What happens if she flips one?</p>
            </>
        ),
    },
];

// Chapter 04 · Stretching a secret. Starts on chapter 03's last frame (the floor plan and one short key)
// and ends on the Driver's line sealed in CTR (→ chapter 05).
export const StretchingASecret = () => (
    <Stage steps={steps} label="AES: one block of the plan through the four moves and fourteen rounds, the avalanche, and the floor plan encrypted in ECB and CTR modes">
        {(active) => <AesVisual step={active} />}
    </Stage>
);
