/**
 * The catalogue for Introducing: prompts people can answer and the choices for what they are looking
 * for. Shared by the concept (which accepts nothing else) and the frontend; no dependencies.
 */

export const PROMPTS: readonly { id: string; label: string }[] = [
  { id: "ask-me-about", label: "Ask me about…" },
  { id: "proud-project", label: "A project I'm proud of…" },
  { id: "ideal-teammate", label: "My ideal teammate…" },
  { id: "happiest-when", label: "I'm happiest when…" },
  { id: "cant-stop-thinking", label: "The problem I can't stop thinking about…" },
  { id: "superpower", label: "My startup superpower…" },
  { id: "learning-now", label: "Right now I'm learning…" },
];

export const PROMPT_IDS: ReadonlySet<string> = new Set(PROMPTS.map((prompt) => prompt.id));

export type Commitment = "NONE" | "SIDE_PROJECT" | "PART_TIME" | "FULL_TIME";
export type StartTime = "NONE" | "NOW" | "THIS_SEMESTER" | "NEXT_SEMESTER" | "SUMMER";
export type Stage = "NONE" | "IDEA" | "PROTOTYPE" | "LAUNCHED";

/** Labels for each choice; NONE ("not stated") is listed first. */
export const COMMITMENTS: Record<Commitment, string> = {
  NONE: "Not stated",
  SIDE_PROJECT: "Side project",
  PART_TIME: "Part-time",
  FULL_TIME: "Full-time",
};
export const START_TIMES: Record<StartTime, string> = {
  NONE: "Not stated",
  NOW: "Right away",
  THIS_SEMESTER: "This semester",
  NEXT_SEMESTER: "Next semester",
  SUMMER: "This summer",
};
export const STAGES: Record<Stage, string> = {
  NONE: "Not stated",
  IDEA: "Idea",
  PROTOTYPE: "Prototype",
  LAUNCHED: "Launched",
};

export const MAX_PROMPTS = 3;
export const MAX_ANSWER_LENGTH = 300;
export const MAX_LANGUAGES = 8;
