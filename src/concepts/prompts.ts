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

/** Favorite things people can name, up to three each. Display only: they never affect matching. */
export const FAVORITES: readonly { id: string; label: string; example: string }[] = [
  { id: "song", label: "Song", example: "Can't Tell Me Nothing by Kanye West" },
  { id: "artist", label: "Artist", example: "Kanye West" },
  { id: "movie", label: "Movie", example: "Spirited Away" },
  { id: "movie-genre", label: "Movie genre", example: "Sci-fi" },
  { id: "tv-show", label: "TV show", example: "The Bear" },
  { id: "book", label: "Book", example: "Project Hail Mary" },
  { id: "podcast", label: "Podcast", example: "Acquired" },
  { id: "food", label: "Food", example: "Steak" },
  { id: "local-restaurant", label: "Local restaurant", example: "The dumpling place on Mass Ave" },
  { id: "drink", label: "Drink", example: "Iced oat latte" },
  { id: "game", label: "Game", example: "Catan" },
  { id: "sports-team", label: "Sports team", example: "Celtics" },
];

export const FAVORITE_IDS: ReadonlySet<string> = new Set(FAVORITES.map((favorite) => favorite.id));

export type Commitment = "NONE" | "SIDE_PROJECT" | "PART_TIME" | "FULL_TIME";
export type StartTime = "NONE" | "NOW" | "THIS_SEMESTER" | "NEXT_SEMESTER" | "SUMMER";
export type Stage = "NONE" | "IDEA" | "PROTOTYPE" | "LAUNCHED";
export type WorkMode = "NONE" | "IN_PERSON" | "HYBRID" | "REMOTE";
export type Compensation = "NONE" | "EQUITY" | "PAID" | "UNPAID" | "CREDIT" | "OPEN";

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

export const WORK_MODES: Record<WorkMode, string> = {
  NONE: "Not stated",
  IN_PERSON: "In person",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};
export const COMPENSATIONS: Record<Compensation, string> = {
  NONE: "Not stated",
  EQUITY: "Equity",
  PAID: "Paid",
  UNPAID: "Unpaid, for the experience",
  CREDIT: "Class credit or UROP",
  OPEN: "Open to discuss",
};

/** Pitch details: three short answers, team size, open roles, and a deck link. */
export const MAX_PITCH_ANSWER = 400;
export const MAX_TEAM_SIZE = 50;
export const MAX_ROLES_OPEN = 4;
export const MAX_ROLE_LENGTH = 40;

export const MAX_PROMPTS = 3;
export const MAX_FAVORITES = 3;
export const MAX_FAVORITE_LENGTH = 80;
export const MAX_ANSWER_LENGTH = 300;
export const MAX_LANGUAGES = 8;
