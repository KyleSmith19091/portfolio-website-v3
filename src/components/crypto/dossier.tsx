import { motion } from "framer-motion";
import { ReactNode } from "react";
import { RoleGlyph } from "./glyph";
import { Redacted } from "./redacted";
import { duration, ease, labelClass, Role, roles } from "./tokens";

export type DossierProps = {
    role: Role;
    summary: ReactNode;
    // Field rows; a string value is shown in clear, a { redacted } value is blacked out
    fields: { label: string; value: string | { redacted: string } }[];
    index?: number;
};

// A case-file card for one member of the crew. Identities stay redacted: nobody, including Varga, knows them yet.
export const Dossier = ({ role, summary, fields, index = 0 }: DossierProps) => (
    <motion.article
        className="not-prose border-t-2 border-[#171717] pt-4 space-y-4"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: duration.base, delay: index * 0.12, ease }}
    >
        <div className="flex items-center justify-between">
            <span className={labelClass}>Subject {String.fromCharCode(65 + index)}</span>
            <RoleGlyph role={role} size={22} />
        </div>
        <h3 className="text-2xl lg:text-3xl tracking-tight font-medium">{roles[role].name}</h3>
        <p className="text-[15px] leading-relaxed">{summary}</p>
        <dl className="grid grid-cols-[6.5rem_1fr] gap-y-1.5 text-sm">
            {fields.map((f) => (
                <div key={f.label} className="contents">
                    <dt className="text-[#70747d]">{f.label}</dt>
                    <dd>{typeof f.value === "string" ? f.value : <Redacted>{f.value.redacted}</Redacted>}</dd>
                </div>
            ))}
        </dl>
    </motion.article>
);
