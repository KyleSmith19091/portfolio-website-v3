import { useState } from "react";
import TeX from "../../math";
import { Figure, Slider } from "../figure";
import { color } from "../tokens";
import { CurvePlot, Dot, Flip, PlotLine } from "./curve-plot";
import { CURVE, multiples, multiplyStep } from "@/lib/crypto-math/x25519-demo";

const DOMAIN = { x: [-2, 6] as [number, number], y: [-12, 12] as [number, number] };
const MAX = 8;

const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));
const name = (n: number) => (n === 1 ? "P" : `${n}P`);

// Fig 5.2: slide n and watch nP = (n − 1)P + P built from three points: P, the previous multiple,
// and where their line meets the curve again, flipped to give nP. Earlier multiples stay as faint dots.
export const CurveMultiplier = () => {
    const [n, setN] = useState(2);
    const all = multiples(undefined, MAX);
    const { prev, result, step } = multiplyStep(n);
    const P = all[0]!;
    const line = step && (step.kind === "chord" || step.kind === "tangent") ? step : null;

    return (
        <Figure
            n="5.2"
            title="Multiplying a point"
            width="wide"
            caption="Each step adds P once more: a line through P and the last point, then a flip. The points jump around the curve with no simple pattern."
        >
            <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-12">
                <CurvePlot key={n} curve={CURVE} domain={DOMAIN} width={440} height={520} className="w-full max-w-[26rem]" label={`${name(n)} on the curve y squared = x cubed minus x plus 1`}>
                    {(s) => (
                        <>
                            {all.slice(1, n - 1).map((p, i) => p && <Dot key={i} s={s} x={p.x} y={p.y} tone="faint" label={name(i + 2)} />)}
                            {line && prev && <PlotLine s={s} x={P.x} y={P.y} m={line.lambda} />}
                            {line && <Dot s={s} x={line.third.x} y={line.third.y} tone="ghost" delay={0.5} />}
                            {line && <Flip s={s} x={line.third.x} y={line.third.y} delay={0.8} />}
                            {prev && n > 2 && <Dot s={s} x={prev.x} y={prev.y} label={name(n - 1)} side="left" />}
                            <Dot s={s} x={P.x} y={P.y} label="P" tone={n === 1 ? "result" : "ink"} />
                            {n > 1 && result && <Dot s={s} x={result.x} y={result.y} label={name(n)} tone="result" delay={1.1} />}
                        </>
                    )}
                </CurvePlot>
                <div className="flex flex-col gap-5 w-full max-w-sm">
                    <Slider label="n" value={n} min={1} max={MAX} onChange={setN} />
                    <div className="text-base lg:text-xl min-h-[4.5rem] flex flex-col gap-2">
                        {n === 1 ? (
                            <TeX>{String.raw`P = (1,\ 1)`}</TeX>
                        ) : (
                            <>
                                <TeX>{n === 2 ? String.raw`2P = P + P` : `${n}P = ${name(n - 1)} + P`}</TeX>
                                <span style={{ color: color.red }}><TeX>{String.raw`= (${fmt(result!.x)},\ ${fmt(result!.y)})`}</TeX></span>
                            </>
                        )}
                    </div>
                    <div className="text-xs text-[#70747d]">{n === 2 ? "Adding P to itself: the line just touches the curve at P." : n > 2 ? `Line through P and ${name(n - 1)}, then flip.` : "Slide to start adding."}</div>
                </div>
            </div>
        </Figure>
    );
};
