import { ComponentType } from "react";
import { TheJob } from "./01-the-job";
import { EverythingIsANumber } from "./02-everything-is-a-number";
import { TheKeyCancels } from "./03-the-key-cancels";
import { ANumberUsedOnce } from "./04-a-number-used-once";
import { WalkingTheCurve } from "./05-walking-the-curve";
import { TheUndercoverArchitect } from "./06-the-undercover-architect";
import { CaughtAnyway } from "./07-caught-anyway";

export type Chapter = {
    file: number;
    title: string;
    // Short name, used in docs and as a fallback label
    short: string;
    // The crew's problem this chapter solves. Writing guidance: weave it into the prose, never show it as a heading
    problem?: string;
    // Varga's new capability, shown as a VargaNote in the margin where it happens
    threat?: string;
    // Planned beats, shown by the placeholder until the chapter is written
    beats: string[];
    // The written chapter; undefined renders a placeholder
    Component?: ComponentType;
};

export const chapterId = (file: number) => `file-${file.toString().padStart(2, "0")}`;

// Order, titles and problems for the whole article. See docs/modern-cryptography/PLAN.md.
export const chapters: Chapter[] = [
    {
        file: 1,
        title: "The Job",
        short: "The job",
        Component: TheJob,
        problem: "Three strangers need to plan a heist over a network the police can see.",
        threat: "See every packet that crosses the network.",
        beats: [
            "Wireframe museum, camera pushes in to The Lantern Bearer",
            "Camera pulls back: the crew appear around the portrait (redacted)",
            "Inspector Varga and the wiretap",
            "Confidentiality, integrity, authenticity",
            "Kerckhoffs's principle",
            "Exhibit 7 appears, sealed",
        ],
    },
    {
        file: 2,
        title: "Everything is a number",
        short: "Bytes",
        Component: EverythingIsANumber,
        problem: "Before we can lock a message, what exactly is a message?",
        beats: [
            "Zoom out from Exhibit 7's first byte (d7) to a line of the plan",
            "“VAULT OPENS 02:10” → UTF-8 → hex → bits → one number",
            "Plaintext, cipher, ciphertext, key",
            "Hand-off: the line's bits over a random key of the same length",
        ],
    },
    {
        file: 3,
        title: "The key cancels out",
        short: "S-box",
        Component: TheKeyCancels,
        problem: "If one key seals every message, what stops Varga lining two of them up?",
        threat: "XOR two ciphertexts sealed with the same key.",
        beats: [
            "XOR is AES's first move: floor plan ⊕ key = noise",
            "Second drawing, same key",
            "c₁ ⊕ c₂ = (m₁ ⊕ k) ⊕ (m₂ ⊕ k) = m₁ ⊕ m₂",
            "XOR is linear: we need a non-linear step after the key",
            "The S-box: a lookup table",
            "S(a ⊕ b) ≠ S(a) ⊕ S(b)",
            "Rules: reversible, avalanche, nothing up the sleeve",
            "Invert: why 1/x (lopsided curve)",
            "Multiplying bytes: shift, XOR, fold; 56 × 87 = 1",
            "Mix: inversion's tells", "Each bit = XOR of five (ring)", "Why five bits: even counts collide", "The constant 63: no fixed points",
            "Silhouette: equal pieces still come out equal",
        ],
    },
    {
        file: 4,
        title: "A number used once",
        short: "Nonce",
        Component: ANumberUsedOnce,
        problem: "With one key, equal pieces of plan still come out equal. How do we hide even that?",
        beats: [
            "Any fixed lock leaks where messages agree",
            "A nonce: one public number per message",
            "Sent in the clear, next to the ciphertext",
            "Counter mode: AES(key, nonce ‖ counter) → keystream",
            "Counting vs 12 random bytes (2⁹⁶)",
            "Same nonce twice: keystreams cancel",
            "Stuck counter: the plan shows through",
            "AES in real life: https, Signal, WhatsApp",
            "Hand-off: how do you share the key in the first place?",
        ],
    },
    {
        file: 5,
        title: "Walking the curve",
        short: "X25519",
        Component: WalkingTheCurve,
        problem: "They have never met. How can they agree on a secret while Varga listens?",
        threat: "Hear every word of the key exchange.",
        beats: [
            "Two secrets, two public numbers, one shared result",
            "X25519 step by step",
            "An elliptic curve: y² = x³ + ax + b (check a point, mirror)",
            "Fig: sliders for a and b",
            "Adding points: line, third point, flip; tangent for 2P",
            "Fig: slider for nP",
            "Forward by doubling, no way back",
            "The real curve wraps at 2²⁵⁵ − 19",
            "a · (b · G) = b · (a · G)",
            "Hand-off: who sent this number?",
        ],
    },
    {
        file: 6,
        title: "The undercover Architect",
        short: "Ed25519",
        Component: TheUndercoverArchitect,
        problem: "How can the Insider verify the instructions actually came from the Architect?",
        threat: "Sit in the middle and pose as the Architect.",
        beats: [
            "Varga in the middle swaps the public numbers",
            "Signatures: only one can make, anyone can check",
            "Public signing key printed in an auction catalogue",
            "Hashes: SHA-512, one character flips half the bits",
            "Sign: s, P = s·G, r = hash(secret, message), R = r·G, h, S = r + h·s",
            "Check: S·G = R + h·P, and why",
            "Fig: try to forge it",
            "The signed exchange; hand-off: a seized laptop",
        ],
    },
    {
        file: 7,
        title: "Caught anyway",
        short: "Together",
        Component: CaughtAnyway,
        problem: "Putting every piece together.",
        beats: [
            "The whole protocol: Ed25519 keys, signed X25519, hash, AES-GCM",
            "One job each; every https:// page",
            "Encryption doesn't hide who is talking",
            "3D ending: the crew in prison",
        ],
    },
];
