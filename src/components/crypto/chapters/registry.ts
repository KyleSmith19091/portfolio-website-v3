import { ComponentType } from "react";
import { TheJob } from "./01-the-job";
import { EverythingIsANumber } from "./02-everything-is-a-number";
import { TheKeyCancels } from "./03-the-key-cancels";
import { TheSBox } from "./04-the-s-box";
import { WalkingTheCurve } from "./05-walking-the-curve";
import { TheUndercoverArchitect } from "./06-the-undercover-architect";
import { CaughtAnyway } from "./07-caught-anyway";

export type Chapter = {
    file: number;
    title: string;
    Component: ComponentType;
};

export const chapterId = (file: number) => `file-${file.toString().padStart(2, "0")}`;

// The article's chapters, in order
export const chapters: Chapter[] = [
    { file: 1, title: "The Job", Component: TheJob },
    { file: 2, title: "Everything is a number", Component: EverythingIsANumber },
    { file: 3, title: "Linearity", Component: TheKeyCancels },
    { file: 4, title: "The S-box", Component: TheSBox },
    { file: 5, title: "Elliptic Curves", Component: WalkingTheCurve },
    { file: 6, title: "Signatures", Component: TheUndercoverArchitect },
    { file: 7, title: "Caught anyway", Component: CaughtAnyway },
];
