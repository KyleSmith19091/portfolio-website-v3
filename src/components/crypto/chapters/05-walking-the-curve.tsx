import { CurveExplorer } from "../figures/curve-explorer";
import { CurveMultiplier } from "../figures/curve-multiplier";
import { Stage, StageStep } from "../stage";
import { AddVisual, CurveVisual, ExchangeVisual, RealVisual } from "./05-visual";

// Each stage's steps line up with its step constants in 05-visual.tsx (EXCHANGE, CURVE_STEP, ADD, REAL)

const exchangeSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>The way out: the Architect and the Insider each pick a secret number and keep it to themselves.</p>
                <p className="text-[#70747d]">From it, each makes a public number and sends it over the network. Varga sees both.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Each then combines their own secret with the other&apos;s public number. Both get the same result, and that becomes their AES key.</p>
                <p className="text-[#70747d]">Varga has both public numbers but neither secret, so she can&apos;t do the same.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>For this to work, turning a secret into a public number has to be easy, and going back has to be practically impossible.</p>
                <p className="text-[#70747d]">X25519 gets that from a curve.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>In X25519 the steps are: pick a secret number a. Multiply a starting point G on the curve by a. Send the result, A.</p>
                <p className="text-[#70747d]">When B arrives, multiply it by a. The Insider does the same with b and A, and both land on the same point. To see what multiplying a point means, we need the curve.</p>
            </>
        ),
    },
];

const curveSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>An elliptic curve is every point (x, y) that makes an equation like this true: y² = x³ + ax + b.</p>
                <p className="text-[#70747d]">Pick numbers for a and b and you get a curve. Here a = −1 and b = 1.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Check a point: x = 1, y = 1. The left side is 1² = 1. The right side is 1³ − 1 + 1 = 1. They match, so (1, 1) is on the curve.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The curve is a mirror image top to bottom. y² is the same for y and −y, so (1, −1) is on it too.</p>
            </>
        ),
    },
];

const addSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Points on the curve can be added. Start with two, P and Q, and draw a straight line through them.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The line hits the curve at one more point.</p>
                <p className="text-[#70747d]">A straight line meets this kind of curve at most three times.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Flip that point to the other side of the x-axis. That&apos;s P + Q.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>To add P to itself, use the line that just touches the curve at P. Flip where it lands and you have 2P.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Multiplying a point by a whole number is just adding it again and again. 3P is 2P + P. 4P is 3P + P.</p>
            </>
        ),
    },
];

const realSteps: StageStep[] = [
    {
        kind: "body",
        content: (
            <>
                <p>Going forward is fast. To get a · G you don&apos;t add G a times. You double, 2G, 4G, 8G…, adding G where needed. For a 32-byte secret that&apos;s 255 rounds.</p>
                <p className="text-[#70747d]">Going back, from a · G to a, has no known shortcut. The best methods would take far longer than the age of the universe.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>The real curve is y² = x³ + 486662x² + x, and it only uses whole numbers that wrap around at 2²⁵⁵ − 19. That number is where the name 25519 comes from.</p>
                <p className="text-[#70747d]">Wrapping turns the smooth curve into scattered dots, but adding points works the same way.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>Both sides meet because a · (b · G) and b · (a · G) are both G added a × b times.</p>
            </>
        ),
    },
    {
        kind: "body",
        content: (
            <>
                <p>One gap is left. When a public number arrives, the Insider has no way to tell whether it came from the Architect or from Varga.</p>
            </>
        ),
    },
];

// Chapter 05 · Walking the curve. The key exchange, the curve, adding and multiplying points (two
// figures to play with), then back to the real X25519 exchange.
export const WalkingTheCurve = () => (
    <>
        <Stage steps={exchangeSteps} label="The key exchange: two secrets, two public numbers, one shared result">
            {(active) => <ExchangeVisual step={active} />}
        </Stage>
        <Stage steps={curveSteps} label="The elliptic curve y squared = x cubed minus x plus 1">
            {(active) => <CurveVisual step={active} />}
        </Stage>
        <CurveExplorer />
        <Stage steps={addSteps} label="Adding points on the curve, and multiplying by repeated adding">
            {(active) => <AddVisual step={active} />}
        </Stage>
        <CurveMultiplier />
        <Stage steps={realSteps} label="Why X25519 is one-way, the real curve, and the shared secret">
            {(active) => <RealVisual step={active} />}
        </Stage>
    </>
);
