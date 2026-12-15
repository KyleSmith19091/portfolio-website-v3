import { ReactNode } from "react";
import { labelClass } from "./tokens";

// One piece of text in a stage: scene = timestamped story beat; body = exposition.
// figure: false leaves out this step's figure, so its text runs on into the next step's.
type StepCommon = { note?: ReactNode; figure?: false };
export type StageStep =
    | ({ kind: "scene"; time: string; place: string; content: ReactNode } & StepCommon)
    | ({ kind: "body"; content: ReactNode } & StepCommon);

type StageProps = {
    steps: StageStep[];
    // The chapter's visual, given the step index whose state it should show
    children: (step: number) => ReactNode;
    // Accessible description of the visual as a whole
    label?: string;
};

// A chapter as a plain article: every step's text, each followed by the visual in that step's state
export const Stage = ({ steps, children, label }: StageProps) => (
    <section className="not-prose my-6 space-y-4" aria-label={label}>
        {steps.map((step, i) => (
            <div key={i} className="space-y-4">
                <StepText step={step} />
                {step.figure !== false && <div className="py-2 flex justify-center">{children(i)}</div>}
            </div>
        ))}
    </section>
);

const StepText = ({ step }: { step: StageStep }) => (
    <div>
        {step.kind === "scene" && (
            <div className="space-y-2 border-l-2 border-[#171717] pl-4">
                <div className={labelClass}><span className="text-[#171717]">{step.time}</span> · {step.place}</div>
                <div className="space-y-2 text-lg leading-normal">{step.content}</div>
            </div>
        )}
        {step.kind === "body" && <div className="space-y-2 text-lg leading-normal">{step.content}</div>}
        {step.note && <div className="mt-3">{step.note}</div>}
    </div>
);
