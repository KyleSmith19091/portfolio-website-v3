import { Canvas } from "@react-three/fiber";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import Magnetic from "../../magnetic";
import { RisingTitle } from "../title";
import { color, labelClass } from "../tokens";
import { MuseumScene } from "./museum-scene";

const dateFormatter = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });

type MuseumHeroProps = { title: string; date?: Date; author?: string };

// Opening screen: the title sits over a wireframe Gallery 9. Scrolling pins the scene and dollies the
// camera down the hall to The Lantern Bearer, where the story begins. Breaks out of the prose column.
export const MuseumHero = ({ title, date, author }: MuseumHeroProps) => {
    const ref = useRef<HTMLElement>(null);
    const reduced = !!useReducedMotion();
    const visible = useInView(ref, { margin: "100px" });
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

    // Pull the hero up behind the navbar so the opening screen fills the viewport exactly
    const [lift, setLift] = useState(0);
    useLayoutEffect(() => {
        const measure = () => {
            if (!ref.current) return;
            const prev = parseFloat(ref.current.style.marginTop || "0");
            setLift(ref.current.getBoundingClientRect().top + window.scrollY - prev);
        };
        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, []);

    // Beats of the pinned prologue, as windows of scroll progress (camera keyframes live in museum-scene.tsx)
    const titleOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);
    const titleY = useTransform(scrollYProgress, [0, 0.12], [0, -60]);
    const cueOpacity = useTransform(scrollYProgress, [0, 0.04], [1, 0]);
    const labelOpacity = useTransform(scrollYProgress, [0.24, 0.3, 0.44, 0.5], [0, 1, 1, 0]);
    const labelY = useTransform(scrollYProgress, [0.24, 0.3], [16, 0]);
    const sceneOpacity = useTransform(scrollYProgress, [0.3, 0.35, 0.44, 0.5], [0, 1, 1, 0]);
    const sceneY = useTransform(scrollYProgress, [0.3, 0.35], [24, 0]);
    const metOpacity = useTransform(scrollYProgress, [0.9, 0.95], [0, 1]);
    const metY = useTransform(scrollYProgress, [0.9, 0.95], [24, 0]);

    return (
        <header ref={ref} className="not-prose relative w-screen ml-[calc(50%-50vw)] h-[600vh]" style={{ marginTop: -lift }}>
            <div className="sticky top-0 h-screen overflow-hidden">
                <motion.div
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1.4, delay: 0.3 }}
                >
                    <Canvas
                        frameloop={visible ? "always" : "never"}
                        dpr={[1, 2]}
                        camera={{ fov: 50, near: 0.1, far: 80, position: [0, 3.3, 8.5] }}
                        aria-label="Wireframe drawing of a museum gallery with a framed painting of a cloaked figure holding a lantern on the far wall"
                    >
                        <MuseumScene progress={scrollYProgress} reduced={reduced} />
                    </Canvas>
                </motion.div>

                {/* The scene dissolves into the page at its lower edge, so scrolling on feels continuous */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-white" />

                {/* Title over the scene; a white wash under it keeps it legible against the lines */}
                <motion.div
                    className="absolute inset-x-0 bottom-0 px-4 lg:px-12 pb-10 lg:pb-14 pt-32 bg-gradient-to-t from-white via-white/85 to-transparent"
                    style={{ opacity: titleOpacity, y: titleY }}
                >
                    <div className="mx-auto max-w-7xl space-y-6">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.2 }}>
                            <Magnetic>
                                <Link href="/blog" className={`underline-link ${labelClass}`}>← All posts</Link>
                            </Magnetic>
                        </motion.div>
                        <RisingTitle text={title} className="text-[14vw] lg:text-[8.5vw]" delay={0.3} />
                        <motion.div
                            className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <p className="max-w-xl text-lg lg:text-2xl leading-snug">
                                Three strangers, one painting, and an inspector who can see every packet.
                            </p>
                            <p className={labelClass}>
                                {[author, date && dateFormatter.format(date)].filter(Boolean).join(" · ")}
                            </p>
                        </motion.div>
                    </div>
                </motion.div>

                {/* Scroll cue */}
                <motion.div className="absolute right-4 lg:right-12 top-1/2 flex flex-col items-center gap-3" style={{ opacity: cueOpacity }}>
                    <motion.div className="w-2 h-2 bg-black rounded-full" animate={reduced ? {} : { y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} />
                    <span className={`${labelClass} [writing-mode:vertical-rl]`}>Scroll</span>
                </motion.div>

                {/* Opening scene, told over the painting */}
                <motion.div
                    className="absolute left-4 lg:left-12 bottom-10 lg:bottom-14 max-w-[20rem] space-y-4"
                    style={{ opacity: sceneOpacity, y: sceneY }}
                >
                    <div className={labelClass}><span className="text-[#171717]">Thursday · 23:12</span> · Halvorsen Museum</div>
                    <p className="text-xl lg:text-2xl leading-snug tracking-tight">
                        It has hung here for ninety-one years. The guards stopped noticing it decades ago.
                    </p>
                    <p className="text-xl lg:text-2xl leading-snug tracking-tight">Three people have not.</p>
                </motion.div>

                {/* Closing line over the crew */}
                <motion.div
                    className="absolute left-4 lg:left-12 bottom-10 lg:bottom-14 max-w-sm"
                    style={{ opacity: metOpacity, y: metY }}
                >
                    <p className="text-xl lg:text-2xl leading-snug tracking-tight">
                        They have never met, and they intend to keep it that way.
                    </p>
                </motion.div>

                {/* Museum wall label, revealed when the camera arrives */}
                <motion.div
                    className="absolute right-4 lg:right-12 bottom-10 lg:bottom-14 w-60 border-t pt-3 space-y-1"
                    style={{ opacity: labelOpacity, y: labelY, borderColor: color.ink }}
                >
                    <div className="text-base">The Lantern Bearer</div>
                    <div className="text-sm text-[#70747d]">Unknown Dutch master, c. 1640</div>
                    <div className="text-sm text-[#70747d]">Oil on canvas · Gallery 9</div>
                </motion.div>
            </div>
        </header>
    );
};
