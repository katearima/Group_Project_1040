/**
 * The portrait catalogue and palette for Portraying. Shared by the concept (which accepts nothing else)
 * and the frontend picker (which offers exactly this), so it has no dependencies.
 *
 * Included: single human figures shown as a portrait or full body, in every gender form and skin tone
 * the emoji supports, up to Emoji 14.0 so they render on current systems. Excluded: smileys and other
 * faces, body parts, groups (couples, families, wrestlers, bunny ears), and non-human or fantasy
 * figures (zombie, genie, vampire, elf, fairy, merperson, angel, troll).
 */

export type PortraitGender = "person" | "woman" | "man";

export interface Portrait {
  /** Stable key for the picker. */
  id: string;
  label: string;
  /** The emoji for each gender form it has, without a skin tone. */
  forms: Partial<Record<PortraitGender, string>>;
  /** Whether it takes the five skin-tone modifiers. */
  tones: boolean;
}

const ZWJ = "‍";
const FEMALE = "♀️";
const MALE = "♂️";
const PERSON = "\u{1F9D1}";
const MAN = "\u{1F468}";
const WOMAN = "\u{1F469}";

/** Default yellow, then light to dark. */
export const SKIN_TONES = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"] as const;

/** An emoji whose woman and man forms add a female or male sign to it, e.g. 🤦 🤦‍♀️ 🤦‍♂️. */
function signed(id: string, label: string, base: string, tones = true): Portrait {
  return { id, label, forms: { person: base, woman: base + ZWJ + FEMALE, man: base + ZWJ + MALE }, tones };
}

/** An emoji built from person, woman, or man plus an object, e.g. 🧑‍💻 👩‍💻 👨‍💻. */
function joined(id: string, label: string, object: string): Portrait {
  return { id, label, forms: { person: PERSON + ZWJ + object, woman: WOMAN + ZWJ + object, man: MAN + ZWJ + object }, tones: true };
}

function only(id: string, label: string, forms: Portrait["forms"], tones = true): Portrait {
  return { id, label, forms, tones };
}

export const PORTRAITS: readonly Portrait[] = [
  // People
  only("adult", "Adult", { person: PERSON, woman: WOMAN, man: MAN }),
  only("child", "Child", { person: "\u{1F9D2}", woman: "\u{1F467}", man: "\u{1F466}" }),
  only("baby", "Baby", { person: "\u{1F476}" }),
  only("older", "Older adult", { person: "\u{1F9D3}", woman: "\u{1F475}", man: "\u{1F474}" }),
  signed("blond", "Blond hair", "\u{1F471}"),
  signed("beard", "Beard", "\u{1F9D4}"),
  joined("red-hair", "Red hair", "\u{1F9B0}"),
  joined("curly-hair", "Curly hair", "\u{1F9B1}"),
  joined("white-hair", "White hair", "\u{1F9B3}"),
  joined("bald", "Bald", "\u{1F9B2}"),
  only("skullcap", "Skullcap", { person: "\u{1F472}" }),
  only("headscarf", "Headscarf", { woman: "\u{1F9D5}" }),
  signed("turban", "Turban", "\u{1F473}"),
  only("crown", "Crown", { person: "\u{1FAC5}", woman: "\u{1F478}", man: "\u{1F934}" }),
  signed("tuxedo", "Tuxedo", "\u{1F935}"),
  signed("veil", "Veil", "\u{1F470}"),
  only("pregnant", "Pregnant", { person: "\u{1FAC4}", woman: "\u{1F930}", man: "\u{1FAC3}" }),
  joined("feeding-baby", "Feeding a baby", "\u{1F37C}"),
  only("claus", "Claus", { person: PERSON + ZWJ + "\u{1F384}", woman: "\u{1F936}", man: "\u{1F385}" }),
  signed("superhero", "Superhero", "\u{1F9B8}"),
  signed("supervillain", "Supervillain", "\u{1F9B9}"),
  signed("mage", "Mage", "\u{1F9D9}"),
  only("ninja", "Ninja", { person: "\u{1F977}" }),

  // Gestures
  signed("frowning", "Frowning", "\u{1F64D}"),
  signed("pouting", "Pouting", "\u{1F64E}"),
  signed("gesturing-no", "Gesturing no", "\u{1F645}"),
  signed("gesturing-ok", "Gesturing OK", "\u{1F646}"),
  signed("tipping-hand", "Tipping hand", "\u{1F481}"),
  signed("raising-hand", "Raising hand", "\u{1F64B}"),
  signed("deaf", "Deaf", "\u{1F9CF}"),
  signed("bowing", "Bowing", "\u{1F647}"),
  signed("facepalming", "Facepalming", "\u{1F926}"),
  signed("shrugging", "Shrugging", "\u{1F937}"),

  // Work
  joined("health-worker", "Health worker", "⚕️"),
  joined("student", "Student", "\u{1F393}"),
  joined("teacher", "Teacher", "\u{1F3EB}"),
  joined("judge", "Judge", "⚖️"),
  joined("farmer", "Farmer", "\u{1F33E}"),
  joined("cook", "Cook", "\u{1F373}"),
  joined("mechanic", "Mechanic", "\u{1F527}"),
  joined("factory-worker", "Factory worker", "\u{1F3ED}"),
  joined("office-worker", "Office worker", "\u{1F4BC}"),
  joined("scientist", "Scientist", "\u{1F52C}"),
  joined("technologist", "Technologist", "\u{1F4BB}"),
  joined("singer", "Singer", "\u{1F3A4}"),
  joined("artist", "Artist", "\u{1F3A8}"),
  joined("pilot", "Pilot", "✈️"),
  joined("astronaut", "Astronaut", "\u{1F680}"),
  joined("firefighter", "Firefighter", "\u{1F692}"),
  signed("police", "Police officer", "\u{1F46E}"),
  signed("detective", "Detective", "\u{1F575}️"),
  signed("guard", "Guard", "\u{1F482}"),
  signed("construction", "Construction worker", "\u{1F477}"),

  // Activities
  signed("walking", "Walking", "\u{1F6B6}"),
  signed("standing", "Standing", "\u{1F9CD}"),
  signed("kneeling", "Kneeling", "\u{1F9CE}"),
  joined("white-cane", "With a white cane", "\u{1F9AF}"),
  joined("motorized-wheelchair", "Motorized wheelchair", "\u{1F9BC}"),
  joined("manual-wheelchair", "Manual wheelchair", "\u{1F9BD}"),
  signed("running", "Running", "\u{1F3C3}"),
  only("dancing", "Dancing", { woman: "\u{1F483}", man: "\u{1F57A}" }),
  only("levitating", "Levitating in a suit", { person: "\u{1F574}️" }),
  signed("massage", "Getting a massage", "\u{1F486}"),
  signed("haircut", "Getting a haircut", "\u{1F487}"),
  signed("steam-room", "Steam room", "\u{1F9D6}"),
  signed("climbing", "Climbing", "\u{1F9D7}"),
  only("fencing", "Fencing", { person: "\u{1F93A}" }, false),
  only("horse-racing", "Horse racing", { person: "\u{1F3C7}" }),
  only("skiing", "Skiing", { person: "⛷️" }, false),
  only("snowboarding", "Snowboarding", { person: "\u{1F3C2}" }),
  signed("golfing", "Golfing", "\u{1F3CC}️"),
  signed("surfing", "Surfing", "\u{1F3C4}"),
  signed("rowing", "Rowing", "\u{1F6A3}"),
  signed("swimming", "Swimming", "\u{1F3CA}"),
  signed("bouncing-ball", "Bouncing a ball", "⛹️"),
  signed("lifting", "Lifting weights", "\u{1F3CB}️"),
  signed("biking", "Biking", "\u{1F6B4}"),
  signed("mountain-biking", "Mountain biking", "\u{1F6B5}"),
  signed("cartwheel", "Cartwheeling", "\u{1F938}"),
  signed("water-polo", "Water polo", "\u{1F93D}"),
  signed("handball", "Handball", "\u{1F93E}"),
  signed("juggling", "Juggling", "\u{1F939}"),
  signed("lotus", "Lotus position", "\u{1F9D8}"),
  only("bath", "Taking a bath", { person: "\u{1F6C0}" }),
  only("in-bed", "In bed", { person: "\u{1F6CC}" }),
];

/**
 * The emoji with a skin tone: the modifier follows the first code point (the person), replacing a
 * variation selector there, e.g. 🏌️‍♀️ becomes 🏌🏽‍♀️.
 */
export function withTone(emoji: string, tone: string): string {
  if (!tone) return emoji;
  const [first = "", ...rest] = Array.from(emoji);
  if (rest[0] === "️") rest.shift();
  return first + tone + rest.join("");
}

/** The form to show for a gender: that gender's form, else the person form, else whatever it has. */
export function formFor(portrait: Portrait, gender: PortraitGender): string {
  return portrait.forms[gender] ?? portrait.forms.person ?? Object.values(portrait.forms)[0]!;
}

/** Every emoji the catalogue allows, in each form and skin tone. */
export const PORTRAIT_EMOJI: ReadonlySet<string> = new Set(
  PORTRAITS.flatMap((portrait) =>
    Object.values(portrait.forms).flatMap((form) => (portrait.tones ? SKIN_TONES.map((tone) => withTone(form, tone)) : [form])),
  ),
);

/** The portrait palette: soft backgrounds that suit emoji, plus a few strong colors from the app. */
export const PORTRAIT_COLORS: readonly string[] = [
  "#cfe0ff",
  "#c9eef0",
  "#d4ecc9",
  "#fbe7a1",
  "#ffd9c7",
  "#f8cfd6",
  "#f1d4f2",
  "#e4dfd4",
  "#1f3fbf",
  "#e8552e",
  "#3e6b2f",
  "#9b4fa0",
];
