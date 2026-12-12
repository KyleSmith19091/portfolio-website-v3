// Elliptic curves over the reals: y² = x³ + ax + b.
// Pure maths, no UI. Figures draw only what this module computes.

export type Curve = { a: number; b: number };
// null is the point at infinity, O
export type RPoint = { x: number; y: number } | null;

const EPS = 1e-9;

export const rhs = ({ a, b }: Curve, x: number) => x * x * x + a * x + b;

export const discriminant = ({ a, b }: Curve) => -16 * (4 * a * a * a + 27 * b * b);

// Singular curves (cusp or self-intersection) don't form a group
export const isSingular = (c: Curve) => Math.abs(4 * c.a ** 3 + 27 * c.b ** 2) < 1e-6;

export const negate = (P: RPoint): RPoint => (P ? { x: P.x, y: -P.y } : null);

export const onCurve = (c: Curve, P: RPoint, tol = 1e-6) => !P || Math.abs(P.y * P.y - rhs(c, P.x)) < tol * Math.max(1, Math.abs(P.y * P.y));

export type AddStep =
    | { kind: "identity"; result: RPoint }              // one input is O
    | { kind: "vertical"; result: null }                // P + (−P) = O
    | { kind: "chord" | "tangent"; lambda: number; third: { x: number; y: number }; result: { x: number; y: number } };

// Point addition with every intermediate exposed, so figures and equations show the same numbers
export const addSteps = (c: Curve, P: RPoint, Q: RPoint): AddStep => {
    if (!P) return { kind: "identity", result: Q };
    if (!Q) return { kind: "identity", result: P };

    const sameX = Math.abs(P.x - Q.x) < EPS;
    if (sameX && Math.abs(P.y + Q.y) < EPS) return { kind: "vertical", result: null };

    const tangent = sameX && Math.abs(P.y - Q.y) < EPS;
    const lambda = tangent ? (3 * P.x * P.x + c.a) / (2 * P.y) : (Q.y - P.y) / (Q.x - P.x);
    // Third intersection, computed exactly rather than by intersecting on screen
    const x3 = lambda * lambda - P.x - Q.x;
    const y3 = lambda * (P.x - x3) - P.y;
    return { kind: tangent ? "tangent" : "chord", lambda, third: { x: x3, y: -y3 }, result: { x: x3, y: y3 } };
};

export const add = (c: Curve, P: RPoint, Q: RPoint): RPoint => addSteps(c, P, Q).result;

// Real roots of x³ + ax + b, ascending (bisection on sign changes; robust for figure-sized domains)
export const cubicRoots = (c: Curve, lo = -50, hi = 50): number[] => {
    const roots: number[] = [];
    const N = 4000;
    let px = lo, pv = rhs(c, lo);
    for (let i = 1; i <= N; i++) {
        const x = lo + ((hi - lo) * i) / N;
        const v = rhs(c, x);
        if (pv === 0) roots.push(px);
        else if (pv * v < 0) {
            let l = px, r = x;
            for (let k = 0; k < 60; k++) {
                const m = (l + r) / 2;
                if (rhs(c, l) * rhs(c, m) <= 0) r = m; else l = m;
            }
            roots.push((l + r) / 2);
        }
        px = x; pv = v;
    }
    return roots;
};

// One closed or open polyline per connected piece of the curve within [xMin, xMax].
// Samples are packed densely near roots, where the curve turns vertical.
export const sampleCurve = (c: Curve, xMin: number, xMax: number, n = 240): { x: number; y: number }[][] => {
    const roots = cubicRoots(c).filter((r) => r > xMin - 1e-9 && r < xMax + 1e-9);
    // Intervals where rhs ≥ 0
    const edges = [xMin, ...roots, xMax];
    const pieces: { x: number; y: number }[][] = [];
    for (let i = 0; i < edges.length - 1; i++) {
        const l = edges[i], r = edges[i + 1];
        const mid = (l + r) / 2;
        if (rhs(c, mid) < 0) continue;
        const lRoot = i > 0, rRoot = i < edges.length - 2;
        const xs: number[] = [];
        for (let k = 0; k <= n; k++) {
            const u = k / n;
            // Ease towards whichever ends are roots
            const t = lRoot && rRoot ? (1 - Math.cos(Math.PI * u)) / 2 : lRoot ? u * u : rRoot ? 1 - (1 - u) * (1 - u) : u;
            xs.push(l + (r - l) * t);
        }
        const upper = xs.map((x) => ({ x, y: Math.sqrt(Math.max(0, rhs(c, x))) }));
        const lower = [...upper].reverse().map((p) => ({ x: p.x, y: -p.y }));
        // Lower branch right→left, then upper left→right: continuous through any root
        pieces.push([...lower, ...upper]);
    }
    return pieces;
};

// Nearest point on the curve to (x, y) in plot units, refined onto the exact curve
export const snapToCurve = (pieces: { x: number; y: number }[][], c: Curve, x: number, y: number, sx = 1, sy = 1): { x: number; y: number } | null => {
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (const piece of pieces) {
        for (const p of piece) {
            const d = ((p.x - x) * sx) ** 2 + ((p.y - y) * sy) ** 2;
            if (d < bestD) { bestD = d; best = p; }
        }
    }
    if (!best) return null;
    const yy = Math.sqrt(Math.max(0, rhs(c, best.x)));
    return { x: best.x, y: best.y >= 0 ? yy : -yy };
};
