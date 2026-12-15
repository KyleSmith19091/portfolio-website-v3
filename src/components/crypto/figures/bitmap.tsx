import { useEffect, useRef } from "react";
import { color } from "../tokens";
import type { Bitmap } from "@/lib/crypto-math/blueprint";

type BitmapViewProps = {
    bitmap: Bitmap;
    // ink = a readable drawing, cipher = noise (muted), red = what Varga recovered
    tone?: "ink" | "cipher" | "red";
    label: string;
    className?: string;
};

const inks = { ink: color.ink, cipher: color.muted, red: color.red };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// A 1-bit drawing on a canvas, one canvas pixel per bit, scaled up with crisp (pixelated) edges.
// Drawn from the bitmap the maths layer returns; nothing is computed here.
export const BitmapView = ({ bitmap, tone = "ink", label, className }: BitmapViewProps) => {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const ctx = ref.current?.getContext("2d");
        if (!ctx) return;
        const { width, height, bits } = bitmap;
        const img = ctx.createImageData(width, height);
        const [r, g, b] = rgb(inks[tone]);
        for (let i = 0; i < bits.length; i++) {
            const on = bits[i] === 1;
            img.data[i * 4] = on ? r : 255;
            img.data[i * 4 + 1] = on ? g : 255;
            img.data[i * 4 + 2] = on ? b : 255;
            img.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    }, [bitmap, tone]);

    return (
        <canvas
            ref={ref}
            width={bitmap.width}
            height={bitmap.height}
            role="img"
            aria-label={label}
            className={`block w-full h-auto ${className ?? ""}`}
            style={{ imageRendering: "pixelated", aspectRatio: `${bitmap.width} / ${bitmap.height}` }}
        />
    );
};
