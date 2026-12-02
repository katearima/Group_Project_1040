import { type Persistence, plain } from "../persistence.ts";
import {
  COMMITMENTS,
  COMPENSATIONS,
  type Commitment,
  type Compensation,
  FAVORITE_IDS,
  MAX_ANSWER_LENGTH,
  MAX_FAVORITE_LENGTH,
  MAX_FAVORITES,
  MAX_LANGUAGES,
  MAX_PITCH_ANSWER,
  MAX_PROMPTS,
  MAX_ROLE_LENGTH,
  MAX_ROLES_OPEN,
  MAX_TEAM_SIZE,
  PROMPT_IDS,
  STAGES,
  START_TIMES,
  type Stage,
  type StartTime,
  WORK_MODES,
  type WorkMode,
} from "./prompts.ts";

export type User = string;

export interface PromptAnswer {
  prompt: string;
  answer: string;
}

export interface FavoriteAnswer {
  favorite: string;
  answer: string;
}

/** The introduction proper, as set by setIntroduction. */
export interface IntroductionFields {
  pronouns: string;
  languages: string[];
  linkedin: string;
  github: string;
  website: string;
  prompts: PromptAnswer[];
  favorites: FavoriteAnswer[];
  commitment: Commitment;
  start: StartTime;
  stage: Stage;
  workMode: WorkMode;
  compensation: Compensation;
}

/** A founder's pitch details, as set by setPitchDetails. */
export interface PitchDetails {
  problem: string;
  solution: string;
  traction: string;
  teamSize: number;
  rolesOpen: string[];
  deckLink: string;
}

/** Every field, as read. */
export type IntroductionRead = IntroductionFields & PitchDetails;

export interface IntroductionRow extends IntroductionRead {
  owner: User;
}

/** A saved row; rows saved before a field existed lack it. */
export type SavedIntroductionRow = { owner: User } & Partial<IntroductionRead>;

export const INVALID_INTRODUCTION_DETAIL =
  "Check your introduction: links must be https, prompts and favorites can't repeat, and answers must fit.";
export const INVALID_PITCH_DETAILS_DETAIL =
  "Check your pitch: each answer must fit, list at most 4 roles, and the deck link must be https.";

/** Refusal INVALID_INTRODUCTION. */
export class InvalidIntroduction extends Error {}
/** Refusal INVALID_PITCH_DETAILS. */
export class InvalidPitchDetails extends Error {}

const NOT_STATED: IntroductionRead = {
  pronouns: "",
  languages: [],
  linkedin: "",
  github: "",
  website: "",
  prompts: [],
  favorites: [],
  commitment: "NONE",
  start: "NONE",
  stage: "NONE",
  workMode: "NONE",
  compensation: "NONE",
  problem: "",
  solution: "",
  traction: "",
  teamSize: 0,
  rolesOpen: [],
  deckLink: "",
};

export interface IntroducingDependencies {
  initial?: Iterable<SavedIntroductionRow>;
  /** Keeps introductions across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ introductions: SavedIntroductionRow[] }>;
}

const text = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length <= max;

/** Empty, or an https URL on `host` (or a subdomain of it) when a host is given. */
function validLink(value: unknown, host?: string): value is string {
  if (!text(value, 200)) return false;
  const trimmed = value.trim();
  if (trimmed === "") return true;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  return host === undefined || url.hostname === host || url.hostname.endsWith(`.${host}`);
}

function validPrompts(value: unknown): value is PromptAnswer[] {
  if (!Array.isArray(value) || value.length > MAX_PROMPTS) return false;
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return false;
    const { prompt, answer } = entry as Record<string, unknown>;
    if (typeof prompt !== "string" || !PROMPT_IDS.has(prompt) || seen.has(prompt)) return false;
    if (!text(answer, MAX_ANSWER_LENGTH) || answer.trim() === "") return false;
    seen.add(prompt);
  }
  return true;
}

function validFavorites(value: unknown): value is FavoriteAnswer[] {
  if (!Array.isArray(value) || value.length > MAX_FAVORITES) return false;
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return false;
    const { favorite, answer } = entry as Record<string, unknown>;
    if (typeof favorite !== "string" || !FAVORITE_IDS.has(favorite) || seen.has(favorite)) return false;
    if (!text(answer, MAX_FAVORITE_LENGTH) || answer.trim() === "") return false;
    seen.add(favorite);
  }
  return true;
}

function validLanguages(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_LANGUAGES &&
    value.every((entry) => text(entry, 40) && entry.trim() !== "")
  );
}

function valid(input: IntroductionFields): boolean {
  return (
    text(input.pronouns, 30) &&
    validLanguages(input.languages) &&
    validLink(input.linkedin, "linkedin.com") &&
    validLink(input.github, "github.com") &&
    validLink(input.website) &&
    validPrompts(input.prompts) &&
    validFavorites(input.favorites) &&
    typeof input.commitment === "string" && Object.hasOwn(COMMITMENTS, input.commitment) &&
    typeof input.start === "string" && Object.hasOwn(START_TIMES, input.start) &&
    typeof input.stage === "string" && Object.hasOwn(STAGES, input.stage) &&
    typeof input.workMode === "string" && Object.hasOwn(WORK_MODES, input.workMode) &&
    typeof input.compensation === "string" && Object.hasOwn(COMPENSATIONS, input.compensation)
  );
}

function validRoles(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_ROLES_OPEN &&
    value.every((entry) => text(entry, MAX_ROLE_LENGTH) && entry.trim() !== "")
  );
}

function validPitch(input: PitchDetails): boolean {
  return (
    text(input.problem, MAX_PITCH_ANSWER) &&
    text(input.solution, MAX_PITCH_ANSWER) &&
    text(input.traction, MAX_PITCH_ANSWER) &&
    Number.isInteger(input.teamSize) && input.teamSize >= 0 && input.teamSize <= MAX_TEAM_SIZE &&
    validRoles(input.rolesOpen) &&
    validLink(input.deckLink)
  );
}

function trimmed(input: IntroductionFields): IntroductionFields {
  return {
    pronouns: input.pronouns.trim(),
    languages: input.languages.map((entry) => entry.trim()),
    linkedin: input.linkedin.trim(),
    github: input.github.trim(),
    website: input.website.trim(),
    prompts: input.prompts.map(({ prompt, answer }) => ({ prompt, answer: answer.trim() })),
    favorites: input.favorites.map(({ favorite, answer }) => ({ favorite, answer: answer.trim() })),
    commitment: input.commitment,
    start: input.start,
    stage: input.stage,
    workMode: input.workMode,
    compensation: input.compensation,
  };
}

function trimmedPitch(input: PitchDetails): PitchDetails {
  return {
    problem: input.problem.trim(),
    solution: input.solution.trim(),
    traction: input.traction.trim(),
    teamSize: input.teamSize,
    rolesOpen: input.rolesOpen.map((entry) => entry.trim()),
    deckLink: input.deckLink.trim(),
  };
}

/** Lets each person say more about themselves than matching needs. Display only. */
export class IntroducingConcept {
  #byOwner = new Map<User, IntroductionRow>();
  readonly #persistence: Persistence<{ introductions: SavedIntroductionRow[] }> | undefined;

  constructor({ initial = [], persistence }: IntroducingDependencies = {}) {
    this.#persistence = persistence;
    for (const row of persistence?.initial?.introductions ?? initial) {
      this.#byOwner.set(row.owner, structuredClone({ ...NOT_STATED, ...row }));
    }
  }

  setIntroduction({ user, ...input }: { user: User } & IntroductionFields): Record<string, never> {
    if (!valid(input)) throw new InvalidIntroduction(INVALID_INTRODUCTION_DETAIL);
    this.#byOwner.set(user, { ...structuredClone(NOT_STATED), ...this.#byOwner.get(user), owner: user, ...trimmed(input) });
    this.#save();
    return {};
  }

  setPitchDetails({ user, ...input }: { user: User } & PitchDetails): Record<string, never> {
    if (!validPitch(input)) throw new InvalidPitchDetails(INVALID_PITCH_DETAILS_DETAIL);
    this.#byOwner.set(user, { ...structuredClone(NOT_STATED), ...this.#byOwner.get(user), owner: user, ...trimmedPitch(input) });
    this.#save();
    return {};
  }

  #save(): void {
    this.#persistence?.save({ introductions: plain(this.#byOwner.values()) });
  }

  _getIntroduction({ user }: { user: User }): IntroductionRead[] {
    const row = this.#byOwner.get(user);
    if (row === undefined) return [];
    const { owner: _owner, ...fields } = structuredClone(row);
    return [fields];
  }
}
