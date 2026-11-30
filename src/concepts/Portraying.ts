import { type Persistence, plain } from "../persistence.ts";
import { PORTRAIT_COLORS, PORTRAIT_EMOJI } from "./portraits.ts";

export type User = string;

export interface PortraitRow {
  owner: User;
  emoji: string;
  color: string;
}

export const INVALID_PORTRAIT_DETAIL = "Choose a person emoji and a color from the picker.";

/** Refusal INVALID_PORTRAIT. */
export class InvalidPortrait extends Error {}

export interface PortrayingDependencies {
  initial?: Iterable<PortraitRow>;
  /** Keeps portraits across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ portraits: PortraitRow[] }>;
}

export class PortrayingConcept {
  #byOwner = new Map<User, PortraitRow>();
  readonly #persistence: Persistence<{ portraits: PortraitRow[] }> | undefined;

  constructor({ initial = [], persistence }: PortrayingDependencies = {}) {
    this.#persistence = persistence;
    for (const row of persistence?.initial?.portraits ?? initial) this.#byOwner.set(row.owner, { ...row });
  }

  setPortrait({ user, emoji, color }: { user: User; emoji: string; color: string }): Record<string, never> {
    if (!PORTRAIT_EMOJI.has(emoji) || !PORTRAIT_COLORS.includes(color)) {
      throw new InvalidPortrait(INVALID_PORTRAIT_DETAIL);
    }
    this.#byOwner.set(user, { owner: user, emoji, color });
    this.#persistence?.save({ portraits: plain(this.#byOwner.values()) });
    return {};
  }

  _getPortrait({ user }: { user: User }): Array<{ emoji: string; color: string }> {
    const row = this.#byOwner.get(user);
    return row === undefined ? [] : [{ emoji: row.emoji, color: row.color }];
  }
}
