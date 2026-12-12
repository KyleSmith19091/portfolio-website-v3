// Elliptic curves over a small prime field F_p: y² ≡ x³ + ax + b (mod p).
// Toy sizes only (p < ~2000); the real thing (Curve25519) uses BigInt in ladder.ts.

export type FieldCurve = { a: number; b: number; p: number };
export type FPoint = { x: number; y: number } | null;

export const mod = (n: number, p: number) => ((n % p) + p) % p;

// Modular inverse via the extended Euclidean algorithm
export const inv = (n: number, p: number): number => {
    let [r0, r1] = [mod(n, p), p];
    let [s0, s1] = [1, 0];
    while (r1 !== 0) {
        const q = Math.floor(r0 / r1);
        [r0, r1] = [r1, r0 - q * r1];
        [s0, s1] = [s1, s0 - q * s1];
    }
    if (r0 !== 1) throw new Error(`${n} has no inverse mod ${p}`);
    return mod(s0, p);
};

export const fRhs = ({ a, b, p }: FieldCurve, x: number) => mod(x * x * x + a * x + b, p);

export const fOnCurve = (c: FieldCurve, P: FPoint) => !P || mod(P.y * P.y, c.p) === fRhs(c, P.x);

// Every affine point, sorted by x then y
export const fPoints = (c: FieldCurve): { x: number; y: number }[] => {
    const squares = new Map<number, number[]>();
    for (let y = 0; y < c.p; y++) {
        const s = mod(y * y, c.p);
        squares.set(s, [...(squares.get(s) ?? []), y]);
    }
    const pts: { x: number; y: number }[] = [];
    for (let x = 0; x < c.p; x++) for (const y of squares.get(fRhs(c, x)) ?? []) pts.push({ x, y });
    return pts;
};

export type FAddStep =
    | { kind: "identity"; result: FPoint }
    | { kind: "vertical"; result: null }
    | { kind: "chord" | "tangent"; lambda: number; third: { x: number; y: number }; result: { x: number; y: number } };

// Same formulas as the reals, with division replaced by multiplication by an inverse
export const fAddSteps = (c: FieldCurve, P: FPoint, Q: FPoint): FAddStep => {
    const { p } = c;
    if (!P) return { kind: "identity", result: Q };
    if (!Q) return { kind: "identity", result: P };
    if (P.x === Q.x && mod(P.y + Q.y, p) === 0) return { kind: "vertical", result: null };

    const tangent = P.x === Q.x && P.y === Q.y;
    const lambda = tangent
        ? mod((3 * P.x * P.x + c.a) * inv(2 * P.y, p), p)
        : mod((Q.y - P.y) * inv(Q.x - P.x, p), p);
    const x3 = mod(lambda * lambda - P.x - Q.x, p);
    const y3 = mod(lambda * (P.x - x3) - P.y, p);
    return { kind: tangent ? "tangent" : "chord", lambda, third: { x: x3, y: mod(-y3, p) }, result: { x: x3, y: y3 } };
};

export const fAdd = (c: FieldCurve, P: FPoint, Q: FPoint): FPoint => fAddSteps(c, P, Q).result;

// [G, 2G, 3G, …] up to (but excluding) O. Length + 1 is the order of G.
export const multiples = (c: FieldCurve, G: { x: number; y: number }): { x: number; y: number }[] => {
    const out: { x: number; y: number }[] = [G];
    let cur: FPoint = G;
    for (let i = 0; i < 4 * c.p + 8; i++) {
        cur = fAdd(c, cur, G);
        if (!cur) break;
        out.push(cur);
    }
    return out;
};

// The point with the largest order, preferring the smallest x (a good generator for figures)
export const bestGenerator = (c: FieldCurve) => {
    let best = { G: fPoints(c)[0], order: 0 };
    for (const P of fPoints(c)) {
        const order = multiples(c, P).length + 1;
        if (order > best.order) best = { G: P, order };
    }
    return best;
};

// Points of the "line" y ≡ λ(x − x₁) + y₁ (mod p): one point per x
export const fLine = (p: number, lambda: number, P: { x: number; y: number }) =>
    Array.from({ length: p }, (_, x) => ({ x, y: mod(lambda * (x - P.x) + P.y, p) }));
