/**
 * The figure catalogue and palette for Portraying. Shared by the concept (which accepts nothing else),
 * the frontend picker (which offers exactly this), and the avatar drawing, so it has no dependencies.
 *
 * Every figure is one person drawn as a professional headshot: head and shoulders in a blazer with a
 * white collar, eyes, and a small mouth. People differ by hairstyle, glasses, and a palette color for
 * the face. No color is a skin tone, so a portrait never says anything about race.
 */

export interface Hairstyle {
  /** Stable id, used in figure ids. */
  id: string;
  label: string;
}

export const HAIRSTYLES: readonly Hairstyle[] = [
  { id: "short", label: "Short" },
  { id: "side-part", label: "Side part" },
  { id: "long", label: "Long" },
  { id: "curly", label: "Curly" },
  { id: "bun", label: "Bun" },
  { id: "ponytail", label: "Ponytail" },
  { id: "headwrap", label: "Headwrap" },
  { id: "bald", label: "Bald" },
];

const GLASSES = "+glasses";

/** A figure id: a hairstyle id, optionally followed by `+glasses`, e.g. `curly+glasses`. */
export function figureId(hairstyle: string, glasses: boolean): string {
  return glasses ? hairstyle + GLASSES : hairstyle;
}

/** The parts of a figure id, or null when it is not in the catalogue. */
export function figureParts(figure: string): { hairstyle: string; glasses: boolean } | null {
  if (!PORTRAIT_FIGURES.has(figure)) return null;
  const glasses = figure.endsWith(GLASSES);
  return { hairstyle: glasses ? figure.slice(0, -GLASSES.length) : figure, glasses };
}

/** Every figure the catalogue allows: each hairstyle with and without glasses. */
export const PORTRAIT_FIGURES: ReadonlySet<string> = new Set(
  HAIRSTYLES.flatMap((style) => [figureId(style.id, false), figureId(style.id, true)]),
);

/**
 * The portrait palette: the team colors plus purple, each with the pale tint drawn behind the
 * figure. None of them is a skin tone; greens are left out because a green face reads as unwell.
 */
export const PORTRAIT_PALETTE: readonly { color: string; tint: string; label: string }[] = [
  { color: "#1f3fbf", tint: "#dfe5f7", label: "Blue" },
  { color: "#e8552e", tint: "#fbe3da", label: "Orange" },
  { color: "#d59bd6", tint: "#f5e8f5", label: "Lilac" },
  { color: "#f2c94c", tint: "#fcf2d3", label: "Yellow" },
  { color: "#afcfe6", tint: "#e8f1f8", label: "Sky" },
  { color: "#9b4fa0", tint: "#efe0f0", label: "Purple" },
];

export const PORTRAIT_COLORS: readonly string[] = PORTRAIT_PALETTE.map((entry) => entry.color);

/** The pale tint behind a palette color (a neutral paper tint for anything else). */
export function tintOf(color: string): string {
  return PORTRAIT_PALETTE.find((entry) => entry.color === color)?.tint ?? "#efeae0";
}

/** A 32-bit FNV-1a hash; stable across browsers and the server. */
export function hash(text: string): number {
  let value = 0x811c9dc5;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** The figure someone gets before choosing one: picked from their username, the same everywhere. */
export function defaultPortrait(username: string): { figure: string; color: string } {
  const seed = hash(username || "?");
  const style = HAIRSTYLES[seed % HAIRSTYLES.length]!;
  const glasses = (seed >>> 5) % 4 === 0;
  const color = PORTRAIT_COLORS[(seed >>> 9) % PORTRAIT_COLORS.length]!;
  return { figure: figureId(style.id, glasses), color };
}
