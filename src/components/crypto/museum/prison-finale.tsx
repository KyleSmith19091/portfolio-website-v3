import { Canvas } from "@react-three/fiber";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { labelClass } from "../tokens";
import { PrisonScene } from "./prison-scene";

// The last screen: a pinned wireframe cell block, in the same style as the opening museum scene.
// Scrolling pulls the camera back along the cells as the crew appear, names no longer redacted,
// then the closing line.
export const PrisonFinale = () => {
    const ref = useRef<HTMLElement>(null);
    const reduced = !!useReducedMotion();
    const visible = useInView(ref, { margin: "100px" });
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

    const sceneOpacity = useTransform(scrollYProgress, [0, 0.06], [0, 1]);
    const placeOpacity = useTransform(scrollYProgress, [0.02, 0.08, 0.25, 0.3], [0, 1, 1, 0]);
    const endOpacity = useTransform(scrollYProgress, [0.72, 0.8], [0, 1]);
    const endY = useTransform(scrollYProgress, [0.72, 0.8], [24, 0]);

    return (
        <section ref={ref} className="not-prose relative w-screen ml-[calc(50%-50vw)] h-[400vh]" aria-label="The three members of the crew, each in a prison cell">
            <div className="sticky top-0 h-screen overflow-hidden">
                <motion.div className="absolute inset-0" style={{ opacity: sceneOpacity }}>
                    <Canvas
                        frameloop={visible ? "always" : "never"}
                        dpr={[1, 2]}
                        camera={{ fov: 50, near: 0.1, far: 60, position: [0, 1.7, 2.6] }}
                        aria-label="Wireframe drawing of three prison cells side by side, one person behind the bars of each"
                    >
                        <PrisonScene progress={scrollYProgress} reduced={reduced} />
                    </Canvas>
                </motion.div>

                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-t from-transparent to-white" />

                <motion.div className="absolute left-4 lg:left-12 top-24 lg:top-28" style={{ opacity: placeOpacity }}>
                    <div className={labelClass}><span className="text-[#171717]">Six months later</span> · Cell block C</div>
                </motion.div>

                <motion.div
                    className="absolute inset-x-0 bottom-0 px-4 lg:px-12 pb-10 lg:pb-14 pt-32 bg-gradient-to-t from-white via-white/85 to-transparent"
                    style={{ opacity: endOpacity, y: endY }}
                >
                    <p className="mx-auto max-w-7xl text-2xl lg:text-4xl leading-snug tracking-tight max-w-2xl">
                        Varga never read a single one of their messages. She didn&apos;t need to.
                    </p>
                </motion.div>
            </div>
        </section>
    );
};
