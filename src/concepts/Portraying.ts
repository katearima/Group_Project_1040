import { type Persistence, plain } from "../persistence.ts";
import { PORTRAIT_COLORS, PORTRAIT_FIGURES } from "./portraits.ts";

export type User = string;

export interface PortraitRow {
  owner: User;
  figure: string;
  color: string;
}

export const INVALID_PORTRAIT_DETAIL = "Choose a figure and a color from the picker.";

/** Refusal INVALID_PORTRAIT. */
export class InvalidPortrait extends Error {}

export interface PortrayingDependencies {
  initial?: Iterable<PortraitRow>;
  /** Keeps portraits across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ portraits: PortraitRow[] }>;
}

function valid(figure: unknown, color: unknown): boolean {
  return typeof figure === "string" && typeof color === "string" && PORTRAIT_FIGURES.has(figure) && PORTRAIT_COLORS.includes(color);
}

export class PortrayingConcept {
  #byOwner = new Map<User, PortraitRow>();
  readonly #persistence: Persistence<{ portraits: PortraitRow[] }> | undefined;

  constructor({ initial = [], persistence }: PortrayingDependencies = {}) {
    this.#persistence = persistence;
    // Rows saved under an older catalogue (such as emoji portraits) are dropped, so those people
    // fall back to their default figure instead of carrying an invalid portrait.
    for (const row of persistence?.initial?.portraits ?? initial) {
      if (valid(row.figure, row.color)) this.#byOwner.set(row.owner, { owner: row.owner, figure: row.figure, color: row.color });
    }
  }

  setPortrait({ user, figure, color }: { user: User; figure: string; color: string }): Record<string, never> {
    if (!valid(figure, color)) throw new InvalidPortrait(INVALID_PORTRAIT_DETAIL);
    this.#byOwner.set(user, { owner: user, figure, color });
    this.#persistence?.save({ portraits: plain(this.#byOwner.values()) });
    return {};
  }

  _getPortrait({ user }: { user: User }): Array<{ figure: string; color: string }> {
    const row = this.#byOwner.get(user);
    return row === undefined ? [] : [{ figure: row.figure, color: row.color }];
  }
}
