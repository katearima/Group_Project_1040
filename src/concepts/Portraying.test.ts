import { describe, expect, test } from "bun:test";
import { InvalidPortrait, PortrayingConcept } from "./Portraying.ts";
import { PORTRAIT_COLORS, PORTRAIT_EMOJI, PORTRAITS, SKIN_TONES, formFor, withTone } from "./portraits.ts";

const BLUE = "#cfe0ff";
const ORANGE = "#e8552e";

describe("PortrayingConcept", () => {
  test("constructs with no arguments and has zero runtime arity", () => {
    expect(PortrayingConcept.length).toBe(0);
    expect(new PortrayingConcept()._getPortrait({ user: "keti" })).toEqual([]);
  });

  test("sets a portrait, then replaces it", () => {
    const concept = new PortrayingConcept();
    const technologist = withTone("\u{1F469}‍\u{1F4BB}", SKIN_TONES[3]);
    expect(concept.setPortrait({ user: "keti", emoji: technologist, color: BLUE })).toEqual({});
    expect(concept._getPortrait({ user: "keti" })).toEqual([{ emoji: technologist, color: BLUE }]);
    concept.setPortrait({ user: "keti", emoji: "\u{1F9D7}", color: ORANGE });
    expect(concept._getPortrait({ user: "keti" })).toEqual([{ emoji: "\u{1F9D7}", color: ORANGE }]);
  });

  test.each([
    ["a smiley", "\u{1F602}", BLUE],
    ["a couple", "\u{1F469}‍❤️‍\u{1F48B}‍\u{1F468}", BLUE],
    ["a body part", "\u{1F44D}", BLUE],
    ["a zombie", "\u{1F9DF}", BLUE],
    ["a skin tone on an emoji without tones", "\u{1F93A}\u{1F3FD}", BLUE],
    ["empty text", "", BLUE],
    ["a color outside the palette", "\u{1F9D1}", "#123456"],
  ])("refuses %s without changes", (_name, emoji, color) => {
    const concept = new PortrayingConcept();
    concept.setPortrait({ user: "bumba", emoji: "\u{1F9D1}", color: BLUE });
    expect(() => concept.setPortrait({ user: "bumba", emoji, color })).toThrow(InvalidPortrait);
    expect(concept._getPortrait({ user: "bumba" })).toEqual([{ emoji: "\u{1F9D1}", color: BLUE }]);
  });

  test("saves every change through persistence and restores it", () => {
    const saved: unknown[] = [];
    const concept = new PortrayingConcept({ persistence: { initial: undefined, save: (state) => saved.push(state) } });
    concept.setPortrait({ user: "keti", emoji: "\u{1F9D7}", color: ORANGE });
    const restored = new PortrayingConcept({ persistence: { initial: saved.at(-1) as any, save: () => {} } });
    expect(restored._getPortrait({ user: "keti" })).toEqual([{ emoji: "\u{1F9D7}", color: ORANGE }]);
  });
});

describe("portrait catalogue", () => {
  test("every entry is a standard emoji and tone support matches Unicode", () => {
    const rgi = /^\p{RGI_Emoji}$/v;
    for (const emoji of PORTRAIT_EMOJI) expect(rgi.test(emoji)).toBe(true);
    const modifierBase = /^\p{Emoji_Modifier_Base}/u;
    for (const portrait of PORTRAITS) {
      expect(modifierBase.test(Array.from(Object.values(portrait.forms)[0]!)[0]!)).toBe(portrait.tones);
    }
  });

  test("includes every gender and skin tone, e.g. all eighteen facepalms", () => {
    const facepalm = PORTRAITS.find((portrait) => portrait.id === "facepalming")!;
    const all = (["person", "woman", "man"] as const).flatMap((gender) => SKIN_TONES.map((tone) => withTone(formFor(facepalm, gender), tone)));
    expect(new Set(all).size).toBe(18);
    for (const emoji of all) expect(PORTRAIT_EMOJI.has(emoji)).toBe(true);
    expect(PORTRAIT_EMOJI.has("\u{1F926}\u{1F3FD}‍♂️")).toBe(true);
  });

  test("the palette has distinct hex colors", () => {
    expect(new Set(PORTRAIT_COLORS).size).toBe(PORTRAIT_COLORS.length);
    for (const color of PORTRAIT_COLORS) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });
});
