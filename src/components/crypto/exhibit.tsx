import { motion } from "framer-motion";
import { ReactNode } from "react";
import { ByteView } from "./byte-view";
import { Stamp } from "./stamp";
import { duration, ease, labelClass } from "./tokens";

type ExhibitProps = {
    number: number;
    bytes: Uint8Array;
    // Evidence-log details, e.g. where it was recovered
    details: { label: string; value: string }[];
    // Bottom line, e.g. the status of the evidence
    status?: ReactNode;
};

// An evidence bag holding ciphertext. Used sealed in the prologue and opened in the epilogue.
export const Exhibit = ({ number, bytes, details, status }: ExhibitProps) => (
    <motion.div
        className="not-prose my-14 relative border-[1.5px] border-[#171717] p-5 lg:p-8 lg:-mx-12"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: duration.base, ease }}
    >
        {/* Punched tag hole, like an evidence label */}
        <span aria-hidden className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-[1.5px] border-[#171717] bg-white" />
        <div className="flex flex-wrap items-start justify-between gap-6 mb-6">
            <dl className="grid grid-cols-[7.5rem_1fr] gap-y-1.5 text-sm">
                {details.map((d) => (
                    <div key={d.label} className="contents">
                        <dt className={labelClass}>{d.label}</dt>
                        <dd className="tabular-nums">{d.value}</dd>
                    </div>
                ))}
            </dl>
            <Stamp size="lg" tilt={-4}>Exhibit {number}</Stamp>
        </div>
        <ByteView bytes={bytes} mode="cipher" format="hex" />
        {status && <div className="mt-6 pt-4 border-t border-[#c4c7cc] text-sm">{status}</div>}
    </motion.div>
);
