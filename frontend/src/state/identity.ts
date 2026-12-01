/**
 * Every person gets a soft orb: two or three colors from the team palette blended over a
 * pale base, chosen from a hash of the username. The same person looks the same everywhere,
 * and the orb is the only place the interface uses strong color for people.
 */

const PALETTE = ["#1f3fbf", "#e8552e", "#d59bd6", "#f2c94c", "#afcfe6"] as const;

export interface Orb {
  initial: string;
  /** A CSS background that paints the orb. */
  background: string;
  /** The orb's dominant color, for small accents that belong to this person. */
  accent: string;
}

/** A 32-bit FNV-1a hash; stable across browsers. */
export function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

export function orb(username: string): Orb {
  const seed = hash(username || "?");
  const pick = (shift: number) => PALETTE[(seed >>> shift) % PALETTE.length];
  const first = pick(0);
  let second = pick(3);
  if (second === first) second = PALETTE[(PALETTE.indexOf(first) + 2) % PALETTE.length];
  const third = pick(6);
  const base = pick(9);
  return {
    initial: (username.trim()[0] ?? "?").toUpperCase(),
    accent: first,
    background: [
      `radial-gradient(circle at 28% 28%, ${first} 0, transparent 60%)`,
      `radial-gradient(circle at 78% 72%, ${second} 0, transparent 62%)`,
      `radial-gradient(circle at 80% 18%, ${third} 0, transparent 50%)`,
      `${base}55`,
    ].join(", "),
  };
}
