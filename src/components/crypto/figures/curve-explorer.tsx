import { useState } from "react";
import TeX from "../../math";
import { Control, Figure, Slider } from "../figure";
import { color } from "../tokens";
import { CurvePlot } from "./curve-plot";
import { curveInfo } from "@/lib/crypto-math/x25519-demo";

const DOMAIN = { x: [-4, 4] as [number, number], y: [-6, 6] as [number, number] };
const START = { a: -1, b: 1 };

const term = (v: number, suffix: string) => {
    if (v === 0) return "";
    const n = Math.abs(v).toFixed(1).replace(/\.0$/, "");
    return ` ${v < 0 ? "-" : "+"} ${n === "1" && suffix ? "" : n}${suffix}`;
};

// Fig 5.1: drag a and b and watch the curve change. Flags the ruled-out curves (4a³ + 27b² = 0).
export const CurveExplorer = () => {
    const [a, setA] = useState(START.a);
    const [b, setB] = useState(START.b);
    const info = curveInfo(a, b);
    return (
        <Figure
            n="5.1"
            title="Make your own curve"
            controls={<Control onClick={() => { setA(START.a); setB(START.b); }} disabled={a === START.a && b === START.b}>Reset</Control>}
            caption="Some choices give one piece, some give two. When 4a³ + 27b² = 0 the curve gets a sharp point or crosses itself, and those choices aren't allowed."
        >
            {/* Fits the text column: plot and controls side by side from md up, stacked below that */}
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
                <CurvePlot curve={{ a, b }} domain={DOMAIN} width={440} height={440} className="w-full max-w-[22rem] md:w-1/2 md:max-w-none" label={`The curve y squared = x cubed plus ${a} x plus ${b}`} />
                <div className="flex flex-col gap-5 w-full md:w-1/2 min-w-0">
                    <div className="text-lg lg:text-2xl"><TeX>{`y^2 = x^3${term(a, "x")}${term(b, "")}`}</TeX></div>
                    <Slider label="a" value={a} min={-5} max={5} step={0.1} onChange={setA} format={(v) => v.toFixed(1)} />
                    <Slider label="b" value={b} min={-5} max={5} step={0.1} onChange={setB} format={(v) => v.toFixed(1)} />
                    <div className="text-sm h-10" style={{ color: info.singular ? color.red : color.muted }}>
                        {info.singular ? "4a³ + 27b² = 0: not allowed" : <>4a³ + 27b² = {info.d.toFixed(1)}</>}
                    </div>
                </div>
            </div>
        </Figure>
    );
};
