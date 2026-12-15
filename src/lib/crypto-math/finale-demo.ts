// Chapter 07: everything together. The crew's whole protocol with its real values: signing keys, the
// signed X25519 exchange, the hashed AES key, and one sealed AES-GCM message.
import { ARCHITECT_SIGNING, signTrace, verifyTrace, keyOf } from "./ed25519-demo";
import { NONCE, architectPublic, insiderPublic, messageKey, sealExhibit7, sharedSecret } from "./exhibit7";
import { derive } from "./plan-line";

export const INSIDER_SIGNING = derive("chapter-07/insider-signing", 32);

// The protocol, in order, with every value the chapter shows
export const protocol = () => {
    const A = architectPublic();
    const B = insiderPublic();
    const sigA = signTrace(ARCHITECT_SIGNING, A).signature;
    const sigB = signTrace(INSIDER_SIGNING, B).signature;
    const sealed = sealExhibit7();
    return {
        signing: { architect: keyOf(ARCHITECT_SIGNING).PBytes, insider: keyOf(INSIDER_SIGNING).PBytes },
        exchange: { A, B, sigA, sigB, okA: verifyTrace(keyOf(ARCHITECT_SIGNING).PBytes, A, sigA).valid, okB: verifyTrace(keyOf(INSIDER_SIGNING).PBytes, B, sigB).valid },
        shared: sharedSecret(),
        key: messageKey(),
        nonce: NONCE,
        sealed,
        ciphertext: sealed.slice(0, sealed.length - 16),
        tag: sealed.slice(sealed.length - 16),
    };
};
