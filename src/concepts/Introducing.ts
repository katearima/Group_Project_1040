import { type Persistence, plain } from "../persistence.ts";
import {
  COMMITMENTS,
  type Commitment,
  MAX_ANSWER_LENGTH,
  MAX_LANGUAGES,
  MAX_PROMPTS,
  PROMPT_IDS,
  STAGES,
  START_TIMES,
  type Stage,
  type StartTime,
} from "./prompts.ts";

export type User = string;

export interface PromptAnswer {
  prompt: string;
  answer: string;
}

/** Every field of an introduction, as set and as read. */
export interface IntroductionFields {
  pronouns: string;
  languages: string[];
  linkedin: string;
  github: string;
  website: string;
  prompts: PromptAnswer[];
  commitment: Commitment;
  start: StartTime;
  stage: Stage;
}

export interface IntroductionRow extends IntroductionFields {
  owner: User;
}

export const INVALID_INTRODUCTION_DETAIL =
  "Check your introduction: links must be https, prompts can't repeat, and answers must fit.";

/** Refusal INVALID_INTRODUCTION. */
export class InvalidIntroduction extends Error {}

export interface IntroducingDependencies {
  initial?: Iterable<IntroductionRow>;
  /** Keeps introductions across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ introductions: IntroductionRow[] }>;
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
    typeof input.commitment === "string" && Object.hasOwn(COMMITMENTS, input.commitment) &&
    typeof input.start === "string" && Object.hasOwn(START_TIMES, input.start) &&
    typeof input.stage === "string" && Object.hasOwn(STAGES, input.stage)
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
    commitment: input.commitment,
    start: input.start,
    stage: input.stage,
  };
}

/** Lets each person say more about themselves than matching needs. Display only. */
export class IntroducingConcept {
  #byOwner = new Map<User, IntroductionRow>();
  readonly #persistence: Persistence<{ introductions: IntroductionRow[] }> | undefined;

  constructor({ initial = [], persistence }: IntroducingDependencies = {}) {
    this.#persistence = persistence;
    for (const row of persistence?.initial?.introductions ?? initial) this.#byOwner.set(row.owner, structuredClone(row));
  }

  setIntroduction({ user, ...input }: { user: User } & IntroductionFields): Record<string, never> {
    if (!valid(input)) throw new InvalidIntroduction(INVALID_INTRODUCTION_DETAIL);
    this.#byOwner.set(user, { owner: user, ...trimmed(input) });
    this.#persistence?.save({ introductions: plain(this.#byOwner.values()) });
    return {};
  }

  _getIntroduction({ user }: { user: User }): IntroductionFields[] {
    const row = this.#byOwner.get(user);
    if (row === undefined) return [];
    const { owner: _owner, ...fields } = structuredClone(row);
    return [fields];
  }
}
