import { VargaNote } from "../margin-note";
import { Chapter } from "./registry";

// Stands in for an unwritten chapter. Deliberately quiet so the page already reads as one continuous
// flow: the problem as a muted paragraph, Varga's capability as a margin note, then the planned beats.
export const ChapterPlaceholder = ({ chapter }: { chapter: Chapter }) => (
    <div className="not-prose py-10 space-y-4 text-[#c4c7cc]">
        {chapter.threat && <VargaNote>{chapter.threat}</VargaNote>}
        {chapter.problem && <p className="text-lg text-[#70747d]">{chapter.problem}</p>}
        <p className="leading-relaxed">{chapter.beats.join("  ·  ")}</p>
        {/* Height so the scroll rhythm can be judged before content exists */}
        <div className="h-[30vh]" />
    </div>
);
