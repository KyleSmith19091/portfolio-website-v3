import "../../../app/globals.css";
import "katex/dist/katex.min.css";
import Head from "next/head";
import { PropsWithChildren, useState } from "react";
import { motion } from "framer-motion";
import Providers from "@/app/providers";
import Cursor, { Reticule } from "@/components/cursor";
import Main from "@/pages/(main)/layout";
import Footer from "@/components/footer";
import { futura } from "@/lib/fonts";
import { pad, Rule } from "@/components/editorial";
import TeX from "@/components/math";
import {
    ByteView, RisingTitle, VargaNote, MarginNote, color, Control, Definition, Derivation, EvidenceBoard, Figure,
    FusedGlyph, KeyChip, labelClass, Redacted, RoleGlyph, roles, ScrambleText, Scene, Slider, Stage, Stamp, Term, hatch,
    Role, utf8, StageStep,
} from "@/components/crypto";
import { CurveWorkbench } from "@/components/crypto/figures/curve-workbench";
import { FieldCurve } from "@/components/crypto/figures/field-curve";

// Unlisted specimen of the design language for "Modern Cryptography Explored".
// Spec: docs/modern-cryptography/DESIGN.md
export default function DesignSpecimen() {
    return (
        <>
            <Head>
                <title>Design language · Modern Cryptography Explored</title>
                <meta name="robots" content="noindex" />
            </Head>
            <Providers>
                <Reticule />
                <Cursor />
                <div className={futura.className}>
                    <Main>
                        <Masthead />
                        <Principles />
                        <Colour />
                        <Grammar />
                        <Typography />
                        <Motion />
                        <Components />
                        <MathsFigures />
                        <Footer />
                    </Main>
                </div>
            </Providers>
        </>
    );
}

// ─── Layout helpers ──────────────────────────────────────────────────────────

const Section = ({ n, title, intro, children }: PropsWithChildren<{ n: number; title: string; intro?: string }>) => (
    <section className="py-20 lg:py-28 space-y-10">
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <span className={labelClass}>§ {pad(n)}</span>
                <div className="flex-1"><Rule /></div>
            </div>
            <RisingTitle text={title} className="text-4xl lg:text-7xl" />
            {intro && <p className="max-w-2xl text-lg text-[#70747d] leading-relaxed">{intro}</p>}
        </div>
        {children}
    </section>
);

const Sub = ({ title, children }: PropsWithChildren<{ title: string }>) => (
    <div className="space-y-5">
        <div className={labelClass}>{title}</div>
        {children}
    </div>
);

const Prose = ({ children }: PropsWithChildren) => (
    <div className="max-w-3xl mx-auto prose [--tw-prose-body:#171717] text-[18px] leading-[1.7]">{children}</div>
);

// ─── Masthead ────────────────────────────────────────────────────────────────

const Masthead = () => (
    <header className="pt-10 lg:pt-20 pb-10 space-y-10">
        <motion.div className="flex items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            <span className={labelClass}>Design language · Specimen</span>
            <Stamp tone="red" size="sm" tilt={-3}>Internal</Stamp>
        </motion.div>
        <RisingTitle text="Modern Cryptography Explored" className="text-[13vw] lg:text-[9vw]" delay={0.2} />
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <p className="max-w-xl text-lg lg:text-2xl leading-snug">
                The case file of <span className="font-medium">The Lantern Job</span>: three strangers, one painting, and an inspector
                who can see <Redacted revealed="inView" delay={1.2}>every single packet</Redacted>.
            </p>
            <Stamp size="lg" tilt={3}>Exhibit 7</Stamp>
        </div>
    </header>
);

// ─── §01 Principles ──────────────────────────────────────────────────────────

const principles = [
    ["One grammar", "Secret, public, encrypted and tampered each look different at a glance, in every figure."],
    ["Red is the police", "Red is reserved for Varga, tampering and failures. Never decorative."],
    ["Two registers", "Story beats are Scenes. Exposition is prose. Maths is a Derivation."],
    ["Depth in the flow", "Derivations are stepped and annotated, never hidden behind a toggle."],
    ["Motion explains", "Every animation shows a transformation or reveals in reading order."],
];

const Principles = () => (
    <Section n={1} title="Principles">
        <ol className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {principles.map(([t, d], i) => (
                <motion.li
                    key={t}
                    className="space-y-2 border-t border-[#c4c7cc] pt-4"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                >
                    <span className="text-sm text-[#70747d] tabular-nums">{pad(i + 1)}</span>
                    <h3 className="text-2xl tracking-tight">{t}</h3>
                    <p className="text-[#70747d] leading-relaxed">{d}</p>
                </motion.li>
            ))}
        </ol>
    </Section>
);

// ─── §02 Colour ──────────────────────────────────────────────────────────────

const swatches: { name: keyof typeof color; use: string }[] = [
    { name: "paper", use: "Background" },
    { name: "ink", use: "Text, strokes, secret fills" },
    { name: "muted", use: "Labels, captions" },
    { name: "faint", use: "Rules, hatch, inactive" },
    { name: "wash", use: "Figure surfaces" },
    { name: "red", use: "Varga, tampering, failure" },
    { name: "redWash", use: "Behind tampered bytes" },
];

const Colour = () => (
    <Section n={2} title="Colour" intro="The site's monochrome palette plus a single accent. No green anywhere: verified is a quiet ink stamp, and only failure is loud.">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {swatches.map((s) => (
                <div key={s.name} className="space-y-3">
                    <div className="aspect-[3/4] border border-[#c4c7cc]" style={{ background: color[s.name] }} />
                    <div>
                        <div className="text-base">{s.name}</div>
                        <div className="font-mono text-xs text-[#70747d]">{color[s.name]}</div>
                        <div className="text-xs text-[#70747d] mt-1">{s.use}</div>
                    </div>
                </div>
            ))}
        </div>
        <div className="flex h-3 w-full">
            <div className="bg-[#171717]" style={{ flex: 60 }} />
            <div className="bg-[#70747d]" style={{ flex: 20 }} />
            <div className="bg-[#c4c7cc]" style={{ flex: 15 }} />
            <div style={{ flex: 3, background: color.red }} />
        </div>
        <p className={labelClass}>Proportion of use: red stays under ~3%</p>
    </Section>
);

// ─── §03 Visual grammar ──────────────────────────────────────────────────────

const grammar = [
    { state: "Secret", rule: "Ink fill, white text. It's redacted.", bytes: [0x9f, 0x3a, 0xc1, 0x07], mode: "secret" as const },
    { state: "Public", rule: "Ink outline. Anyone can see through it.", bytes: [0x45, 0x58, 0x49, 0x54], mode: "plain" as const },
    { state: "Ciphertext", rule: "Faint hatch. Noise.", bytes: [0xda, 0x62, 0x88, 0x53], mode: "cipher" as const },
    { state: "Tampered", rule: "Red outline, red text, red wash.", bytes: [0xda, 0x62, 0x8f, 0x53], mode: "cipher" as const, tampered: [2] },
];

const Grammar = () => (
    <Section n={3} title="Visual grammar" intro="The core of the system. Every byte, key and party in every chapter is drawn with these rules, so readers can follow a figure without reading its legend.">
        <div className="grid gap-px bg-[#c4c7cc] border border-[#c4c7cc] md:grid-cols-2 lg:grid-cols-4">
            {grammar.map((g) => (
                <div key={g.state} className="bg-white p-6 space-y-4">
                    <div className="text-2xl tracking-tight">{g.state}</div>
                    <ByteView bytes={g.bytes} mode={g.mode} tampered={g.tampered} />
                    <p className="text-sm text-[#70747d]">{g.rule}</p>
                </div>
            ))}
        </div>

        <div className="grid gap-12 lg:grid-cols-2">
            <Sub title="Roles: Bauhaus primaries">
                <ul className="space-y-4">
                    {(Object.keys(roles) as Role[]).map((r) => (
                        <li key={r} className="flex items-center gap-5 border-b border-[#f0f0f0] pb-4">
                            <span className="flex gap-3 w-20">
                                <RoleGlyph role={r} size={22} />
                                {r !== "varga" && <RoleGlyph role={r} variant="secret" size={22} />}
                            </span>
                            <span className="text-xl" style={{ color: r === "varga" ? color.red : undefined }}>{roles[r].name}</span>
                            <span className={`${labelClass} ml-auto`}>
                                {r === "varga" ? "the site cursor, watching" : "public · private"}
                            </span>
                        </li>
                    ))}
                </ul>
            </Sub>
            <Sub title="Keys carry their owner's glyph">
                <div className="flex flex-wrap gap-3">
                    <KeyChip kind="private" role="architect" label="Private" hex="9f3ac1077be20d41aa" />
                    <KeyChip kind="public" role="architect" label="Public" hex="45584954204e4f52" />
                    <KeyChip kind="private" role="insider" label="Private" hex="11f0e2c3d4b5a697" />
                    <KeyChip kind="public" role="insider" label="Public" hex="7c2ad0e1f3a4b5c6" />
                    <KeyChip kind="shared" role="architect" with="insider" label="Shared" hex="e0d1c2b3a4958677" />
                    <KeyChip kind="public" role="varga" label="Forged" hex="deadbeefcafe0001" />
                </div>
                <p className="text-sm text-[#70747d] max-w-md">
                    Filled △ is the Architect&apos;s private key, outlined △ is their public key. A shared key fuses two glyphs <FusedGlyph a="architect" b="insider" size={12} /> and
                    gets an inner outline: secret, but made of two things. Anything Varga forges is red.
                </p>
            </Sub>
        </div>
    </Section>
);

// ─── §04 Typography ──────────────────────────────────────────────────────────

const Typography = () => (
    <Section n={4} title="Typography" intro="Futura throughout, a system monospace for data, KaTeX for maths. No italics; register is carried by Scenes and colour instead.">
        <div className="divide-y divide-[#c4c7cc] border-y border-[#c4c7cc]">
            {[
                ["Display", <span key="d" className="text-6xl lg:text-8xl font-medium tracking-tighter leading-[0.9]">Walking the curve</span>],
                ["H2", <span key="h2" className="text-3xl lg:text-4xl font-medium tracking-tight">Why reusing a page is fatal</span>],
                ["H3", <span key="h3" className="text-2xl font-medium tracking-tight">The two-time pad</span>],
                ["Body", <p key="b" className="text-[18px] leading-[1.7] max-w-[65ch]">XOR has a beautiful property: applying the same key twice undoes itself. That is exactly what makes it a perfect lock, and exactly what makes it fatal to reuse.</p>],
                ["Label", <span key="l" className={labelClass}>File 04 · Fig 4.2 · 02:14 · Loading bay</span>],
                ["Data", <span key="m" className="font-mono text-sm tabular-nums">45 58 49 54 20 4e 4f 52 54 48</span>],
                ["Stamp", <Stamp key="s" tilt={-2}>Authentic</Stamp>],
            ].map(([name, el]) => (
                <div key={name as string} className="grid lg:grid-cols-[10rem_1fr] gap-3 items-baseline py-6">
                    <span className={labelClass}>{name}</span>
                    <div>{el}</div>
                </div>
            ))}
        </div>
    </Section>
);

// ─── §05 Motion ──────────────────────────────────────────────────────────────

const Motion = () => {
    const [run, setRun] = useState(0);
    const [open, setOpen] = useState(false);
    const [verdict, setVerdict] = useState<"ok" | "bad" | null>(null);

    return (
        <Section n={5} title="Motion" intro="One easing curve, [0.22, 1, 0.36, 1], at three speeds: fast 0.4s, base 0.8s, slow 1.2s. Every effect shows a transformation.">
            <div className="grid gap-px bg-[#c4c7cc] border border-[#c4c7cc] lg:grid-cols-2">
                <div className="bg-white p-8 space-y-6">
                    <Sub title="Scramble / decrypt">
                        <div key={run} className="font-mono text-2xl lg:text-4xl tracking-tight">
                            <ScrambleText text="VAULT OPENS 02:10" active={run > 0 ? true : undefined} />
                        </div>
                        <Control onClick={() => setRun((r) => r + 1)}>Replay</Control>
                    </Sub>
                </div>
                <div className="bg-white p-8 space-y-6">
                    <Sub title="Redaction wipe">
                        <p className="text-2xl lg:text-3xl tracking-tight">
                            The Insider works the <Redacted revealed={open}>night shift</Redacted> in <Redacted revealed={open} delay={0.15}>conservation</Redacted>.
                        </p>
                        <Control onClick={() => setOpen((o) => !o)} active={open}>{open ? "Redact" : "Declassify"}</Control>
                    </Sub>
                </div>
                <div className="bg-white p-8 space-y-6">
                    <Sub title="Stamp slam">
                        <div className="h-16 flex items-center">
                            {verdict === "ok" && <Stamp show size="lg" tilt={-3}>Authentic</Stamp>}
                            {verdict === "bad" && <Stamp show size="lg" tone="red" tilt={2}>Tampered</Stamp>}
                            {verdict === null && <span className="text-[#c4c7cc]">verify a message →</span>}
                        </div>
                        <div className="flex gap-2">
                            <Control onClick={() => setVerdict(null)}>Reset</Control>
                            <Control onClick={() => setVerdict("ok")}>Valid tag</Control>
                            <Control tone="red" onClick={() => setVerdict("bad")}>Bad tag</Control>
                        </div>
                    </Sub>
                </div>
                <div className="bg-white p-8 space-y-6">
                    <Sub title="Ciphertext surface">
                        <div className="h-24 border border-[#c4c7cc]" style={{ backgroundImage: hatch }} />
                        <p className="text-sm text-[#70747d]">135° hatch in faint, 1px every 6px. Always paired with scrambled glyphs, never used alone as decoration.</p>
                    </Sub>
                </div>
            </div>
        </Section>
    );
};

// ─── §06 Components ──────────────────────────────────────────────────────────

const Components = () => (
    <Section n={6} title="Components" intro="The building blocks of every chapter, in the order a chapter uses them.">
        <Sub title="Scene, exposition and margin notes: no headings, one continuous flow">
            <Prose>
                <p>
                    So the route is encrypted, and Varga can&apos;t read it. The Architect sends it at 23:47 and,
                    for the first time, sleeps well.
                </p>
                <Scene time="23:47" place="Halvorsen Museum · Conservation lab">
                    <p>The Insider&apos;s phone buzzes once. A message from a number that doesn&apos;t exist.</p>
                    <p>Ten bytes of noise. Somewhere between here and the Architect, someone in a grey van has a copy too.</p>
                </Scene>
                <VargaNote>Flip bits in a message she can&apos;t read, and steer the car into a roadblock.</VargaNote>
                <p>
                    Let&apos;s look at what Varga actually holds. She has the <Term>ciphertext</Term>: the ten bytes that crossed the network.
                    She does not have the key, so she cannot read them. But as we&apos;re about to see, she doesn&apos;t need to read them to change their meaning.
                </p>
                <MarginNote label="Aside">Counter mode is what AES-GCM uses under the hood, so this attack is real, not hypothetical.</MarginNote>
                <Definition term="Malleability">
                    A cipher is <span className="font-medium">malleable</span> if an attacker can transform a ciphertext into another valid
                    ciphertext whose plaintext changes in a predictable way, all without knowing the key.
                </Definition>
            </Prose>
        </Sub>

        <Sub title="Figure: interactive, using the grammar (width=wide, inside the prose column)">
            <div className="max-w-3xl mx-auto"><Malleability /></div>
        </Sub>

        <Sub title="Controls">
            <ControlsDemo />
        </Sub>

        <Sub title="Derivation: depth in the main flow (click a line or use ← →)">
            <Prose>
                <Derivation title="Why the flip works" steps={derivation} />
            </Prose>
        </Sub>

        <Sub title="Stage: sticky scrollytelling">
            <StageDemo />
        </Sub>

        <Sub title="Evidence board: scroll to draw the string">
            <EvidenceBoard
                nodes={[
                    { id: "a", x: 120, y: 90, role: "architect", label: "Burner 0417" },
                    { id: "i", x: 600, y: 110, role: "insider", label: "Burner 2290" },
                    { id: "d", x: 360, y: 330, role: "driver", label: "Burner 8803" },
                ]}
                edges={[
                    { from: "a", to: "i", note: "23:47 · 412 B" },
                    { from: "a", to: "d", note: "23:49 · 418 B" },
                    { from: "i", to: "d", note: "02:14 · 3.1 KB" },
                ]}
            />
        </Sub>
    </Section>
);

// Real CTR-style malleability on a 10-byte message (fixed keystream for the specimen)
const PLAIN = "EXIT NORTH";
const KEYSTREAM = [0x9f, 0x3a, 0xc1, 0x07, 0x7b, 0xe2, 0x0d, 0x41, 0xaa, 0x5c];
const encrypt = (s: string) => Array.from(utf8(s), (b, i) => b ^ KEYSTREAM[i]);

const Malleability = () => {
    const original = encrypt(PLAIN);
    const [cipher, setCipher] = useState<number[]>(original);
    const plain = cipher.map((c, i) => c ^ KEYSTREAM[i]);
    const changed = cipher.map((c, i) => (c !== original[i] ? i : -1)).filter((i) => i >= 0);
    const decoded = String.fromCharCode(...plain);

    const flip = (i: number, bit: number) => setCipher((c) => c.map((v, k) => (k === i ? v ^ (1 << bit) : v)));
    // Varga XORs (NORTH ⊕ SOUTH) into the last five bytes, no key needed
    const patch = () => {
        const delta = Array.from(utf8("EXIT NORTH"), (b, i) => b ^ utf8("EXIT SOUTH")[i]);
        setCipher(original.map((c, i) => c ^ delta[i]));
    };

    return (
        <Figure
            n="5.1"
            title="Flipping bits in a message you can't read"
            width="wide"
            controls={
                <>
                    <Control onClick={() => setCipher(original)}>Reset</Control>
                    <Control tone="red" onClick={patch}>Apply Varga&apos;s patch</Control>
                </>
            }
            caption="Click any bit of the ciphertext to flip it. The keystream stays secret, but every flip lands on exactly the same bit of the plaintext. Varga only needs to know (or guess) what the message says."
        >
            <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:gap-12 items-start">
                <div className="space-y-6">
                    <ByteView label="Keystream (secret)" bytes={KEYSTREAM} mode="secret" format="hex" />
                    <ByteView label="Ciphertext (on the wire), click to flip" bytes={cipher} mode="cipher" format="bin" tampered={changed} onFlipBit={flip} />
                    <ByteView label="Decrypted by the Driver" bytes={plain} mode="plain" format="ascii" tampered={changed} />
                </div>
                <div className="flex flex-col items-start gap-4 lg:pt-6">
                    <span className={labelClass}>Driver reads</span>
                    <span className="font-mono text-4xl lg:text-5xl tracking-tight" style={{ color: changed.length ? color.red : color.ink }}>
                        {decoded}
                    </span>
                    {changed.length > 0 && <Stamp show tone="red" tilt={-2}>Modified · undetected</Stamp>}
                </div>
            </div>
        </Figure>
    );
};

const derivation = [
    {
        tex: String.raw`C = P \oplus K`,
        note: <>Counter mode encrypts by XORing the plaintext <TeX>{String.raw`P`}</TeX> with a keystream <TeX>{String.raw`K`}</TeX> generated from the secret key.</>,
    },
    {
        tex: String.raw`C' = C \oplus \Delta`,
        note: <>Varga can&apos;t compute <TeX>{String.raw`K`}</TeX>, but she can XOR any value Δ she likes into the ciphertext in transit.</>,
    },
    {
        tex: String.raw`C' \oplus K = (P \oplus K \oplus \Delta) \oplus K`,
        note: <>The Driver decrypts as usual by XORing with the same keystream.</>,
    },
    {
        tex: String.raw`= P \oplus \Delta \quad\text{since } K \oplus K = 0`,
        note: <>XOR is associative and commutative, and anything XOR itself is zero. The keystream cancels completely.</>,
    },
    {
        tex: String.raw`\Delta = \texttt{NORTH} \oplus \texttt{SOUTH} \;\Rightarrow\; P' = \texttt{EXIT SOUTH}`,
        note: <>So if Varga picks Δ as the XOR of what the message says and what she wants it to say, the Driver reads her version. Confidentiality held. Integrity did not.</>,
    },
];

const StageDemo = () => {
    const steps: StageStep[] = [
        { kind: "scene", time: "Friday · 01:10", place: "Two laptops", content: <p>The Architect generates a key pair. The private half is filled: it never leaves the laptop.</p> },
        { kind: "body", content: <p>The Insider does the same. Only the outlined public halves cross the wire, and Varga sees both.</p> },
        { kind: "body", content: <p>Each combines their own private key with the other&apos;s public key, and both arrive at the same shared secret.</p> },
        { kind: "statement", text: "Varga holds two public keys and nothing else." },
    ];
    return (
        <div>
            <Stage steps={steps}>
                {(active) => (
                    <div className="w-full max-w-xl grid grid-cols-3 gap-6 items-center text-center">
                        <Party role="architect" active={active} />
                        <div className="space-y-4">
                            <motion.div animate={{ opacity: active >= 1 ? 1 : 0.15 }} className="flex flex-col items-center gap-2">
                                <RoleGlyph role="varga" size={28} />
                                <span className={labelClass} style={{ color: color.red }}>Varga sees</span>
                                <div className="flex flex-col gap-1 items-center">
                                    <KeyChip kind="public" role="architect" label="Pub" />
                                    <KeyChip kind="public" role="insider" label="Pub" />
                                </div>
                            </motion.div>
                        </div>
                        <Party role="insider" active={active} />
                    </div>
                )}
            </Stage>
        </div>
    );
};

const Party = ({ role, active }: { role: Role; active: number }) => (
    <div className="flex flex-col items-center gap-3">
        <RoleGlyph role={role} size={36} />
        <span className={labelClass}>{roles[role].name}</span>
        <motion.div animate={{ opacity: active >= 0 ? 1 : 0 }}><KeyChip kind="private" role={role} label="Priv" /></motion.div>
        <motion.div animate={{ opacity: active >= 1 ? 1 : 0.15 }}><KeyChip kind="public" role={role} label="Pub" /></motion.div>
        <motion.div animate={{ opacity: active >= 2 ? 1 : 0, y: active >= 2 ? 0 : 10 }}>
            <KeyChip kind="shared" role="architect" with="insider" label="Shared" />
        </motion.div>
    </div>
);

const ControlsDemo = () => {
    const [rounds, setRounds] = useState(10);
    const [mode, setMode] = useState<"hex" | "bin">("hex");
    return (
        <div className="flex flex-wrap items-center gap-6">
            <div className="flex gap-2">
                <Control active={mode === "hex"} onClick={() => setMode("hex")}>Hex</Control>
                <Control active={mode === "bin"} onClick={() => setMode("bin")}>Binary</Control>
            </div>
            <Slider label="AES rounds" value={rounds} min={1} max={14} onChange={setRounds} />
            <Control tone="red">Attack</Control>
            <Control disabled>Disabled</Control>
        </div>
    );
};

// ─── §07 Maths figures ───────────────────────────────────────────────────────

const MathsFigures = () => (
    <Section
        n={7}
        title="Maths figures"
        intro="Pure maths in src/lib/crypto-math (unit tested), a thin SVG drawing layer on top. Figures only draw numbers the library computed, and equations show the same live numbers as the drawing."
    >
        <div className="max-w-3xl mx-auto space-y-4">
            <CurveWorkbench />
            <FieldCurve />
        </div>
    </Section>
);
