/**
 * How a person's name is shown to anyone but themselves: first name and last initial, so last names
 * never leave the owner's own profile. Shared by ProfileSetting and the frontend; no dependencies.
 *
 *   shortName("Lena Ortiz") === "Lena O."
 *   shortName("Mary Ann van der Berg") === "Mary B."
 *   shortName("Prince") === "Prince"
 */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return words[0] ?? "";
  const [initial = ""] = Array.from(words.at(-1)!);
  return `${words[0]} ${initial.toLocaleUpperCase()}.`;
}
