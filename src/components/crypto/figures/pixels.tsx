import { useEffect, useRef } from "react";
import { color } from "../tokens";

type PixelViewProps = {
    // RGBA bytes, four per pixel, as the maths layer returns them (plaintext or ciphertext)
    bytes: Uint8Array;
    width: number;
    height: number;
    // ink = the image as stored, cipher = noise drawn light, red = what Varga sees
    tone?: "ink" | "cipher" | "red";
    label: string;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Draws image bytes as grey pixels, reading each pixel's first (red) byte as its brightness. For a
// ciphertext that's exactly what a viewer would show if you opened the encrypted file as an image.
export const PixelView = ({ bytes, width, height, tone = "ink", label }: PixelViewProps) => {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const ctx = ref.current?.getContext("2d");
        if (!ctx) return;
        const img = ctx.createImageData(width, height);
        const ink = rgb(tone === "red" ? color.red : color.ink);
        // How dark a fully dark byte gets: ciphertext stays light so it reads as noise, not drawing
        const strength = tone === "cipher" ? 0.42 : 1;
        for (let p = 0; p < width * height; p++) {
            const dark = ((255 - bytes[p * 4]) / 255) * strength;
            const shade = tone === "ink" ? [bytes[p * 4], bytes[p * 4], bytes[p * 4]] : ink;
            for (let c = 0; c < 3; c++) img.data[p * 4 + c] = tone === "ink" ? shade[c] : Math.round(255 - (255 - shade[c]) * dark);
            img.data[p * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    }, [bytes, width, height, tone]);

    return (
        <canvas
            ref={ref}
            width={width}
            height={height}
            role="img"
            aria-label={label}
            className="block w-full h-auto"
            style={{ imageRendering: "pixelated", aspectRatio: `${width} / ${height}` }}
        />
    );
};
