import { ComponentType } from "react";
import { TheJob } from "./01-the-job";
import { EverythingIsANumber } from "./02-everything-is-a-number";
import { APerfectLock } from "./03-a-perfect-lock";
import { StretchingASecret } from "./04-stretching-a-secret";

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
            "Hand-off: the line's bits over a page of random bits",
        ],
    },
    {
        file: 3,
        title: "A perfect lock",
        short: "One-time pad",
        Component: APerfectLock,
        problem: "How can the Architect send the plan without the police reading it?",
        threat: "Recover two messages from one reused page.",
        beats: ["Suppose they share a book of random pages", "XOR as a perfect lock (interactive bit grid)", "Proof of perfect secrecy", "Pages run out", "Two-time pad: blueprints reveal each other"],
    },
    {
        file: 4,
        title: "Stretching a secret",
        short: "AES",
        Component: StretchingASecret,
        problem: "How can one short key protect an entire plan?",
        threat: "Spot patterns that leak through a weak cipher.",
        beats: ["One block of the plan in the 4 × 4 state", "AddRoundKey, SubBytes, ShiftRows, MixColumns", "14 rounds, scrubbed", "Avalanche effect", "ECB leaks the floor plan", "CTR mode", "Hand-off: EXIT NORTH sealed in CTR"],
    },
    {
        file: 5,
        title: "EXIT NORTH → EXIT SOUTH",
        short: "Integrity",
        problem: "How can the Driver prove the route wasn't changed on its way to them?",
        threat: "Flip bits in a message she can't read.",
        beats: ["Bit-flip attack playground", "Malleability derivation", "Authentication tags, AES-GCM", "Tampered message rejected"],
    },
    {
        file: 6,
        title: "Mixing paint in public",
        short: "Diffie–Hellman",
        problem: "They have never met. How can they agree on a secret while Varga listens?",
        threat: "Hear every word of the key exchange.",
        beats: ["Paint mixing", "Clock (modular) arithmetic dial", "Diffie–Hellman derivation", "Why the discrete log is hard"],
    },
    {
        file: 7,
        title: "Walking the curve",
        short: "X25519",
        problem: "How do you make that exchange small, fast and hopeless to reverse?",
        threat: "Throw the best known algorithms at every number she hears.",
        beats: ["Point addition (Fig 7.1)", "The shatter into F_p (Fig 7.2)", "Hopping and the discrete log", "Curve25519 and the Montgomery ladder", "Live X25519 → HKDF → AES-GCM key"],
    },
    {
        file: 8,
        title: "The undercover Architect",
        short: "Ed25519",
        problem: "How can the Insider verify the instructions actually came from the Architect?",
        threat: "Sit in the middle and pose as the Architect.",
        beats: ["Man-in-the-middle sting", "Fingerprint hidden in an auction catalogue", "Ed25519 sign / verify", "Signing the ephemeral key"],
    },
    {
        file: 9,
        title: "The raid",
        short: "Forward secrecy",
        problem: "What happens if the Driver's laptop is stolen?",
        threat: "Seize a device and every key on it.",
        beats: ["What the police get: long-term vs ephemeral keys", "Forward secrecy timeline", "Revocation and rotation", "Ratcheting, briefly"],
    },
    {
        file: 10,
        title: "The evidence locker",
        short: "Post-quantum",
        problem: "What if the maths itself breaks one day?",
        threat: "Store everything and wait for a quantum computer.",
        beats: ["Harvest now, decrypt later", "Shor's algorithm in one picture", "2D lattice: good vs bad basis", "Learning With Errors", "ML-KEM and hybrid X25519MLKEM768"],
    },
    {
        file: 11,
        title: "Nobody read the messages",
        short: "Metadata",
        problem: "What does encryption not hide?",
        threat: "Watch who talks to whom, when, and how much.",
        beats: ["Evidence board drawn on scroll", "The 02:14 burst", "Cell tower by the museum", "Padding, cover traffic, mixnets"],
    },
    {
        file: 12,
        title: "Exhibit 7",
        short: "Exhibit 7",
        problem: "Putting every piece together.",
        beats: ["The full protocol assembles", "Exhibit 7 decrypts, for real", "What each primitive bought them", "Further reading"],
    },
];
