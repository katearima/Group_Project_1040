import { describe, expect, test } from "bun:test";
import { InvalidPortrait, PortrayingConcept } from "./Portraying.ts";
import {
  HAIRSTYLES,
  PORTRAIT_COLORS,
  PORTRAIT_FIGURES,
  PORTRAIT_PALETTE,
  defaultPortrait,
  figureId,
  figureParts,
  tintOf,
} from "./portraits.ts";

const BLUE = "#1f3fbf";
const ORANGE = "#e8552e";

describe("PortrayingConcept", () => {
  test("constructs with no arguments and has zero runtime arity", () => {
    expect(PortrayingConcept.length).toBe(0);
    expect(new PortrayingConcept()._getPortrait({ user: "keti" })).toEqual([]);
  });

  test("sets a portrait, then replaces it", () => {
    const concept = new PortrayingConcept();
    expect(concept.setPortrait({ user: "keti", figure: "curly+glasses", color: BLUE })).toEqual({});
    expect(concept._getPortrait({ user: "keti" })).toEqual([{ figure: "curly+glasses", color: BLUE }]);
    concept.setPortrait({ user: "keti", figure: "bun", color: ORANGE });
    expect(concept._getPortrait({ user: "keti" })).toEqual([{ figure: "bun", color: ORANGE }]);
  });

  test.each([
    ["an emoji", "\u{1F469}‍\u{1F4BB}", BLUE],
    ["an unknown hairstyle", "mohawk", BLUE],
    ["glasses twice", "curly+glasses+glasses", BLUE],
    ["glasses alone", "+glasses", BLUE],
    ["empty text", "", BLUE],
    ["a color outside the palette", "short", "#123456"],
    ["a skin tone color", "short", "#d5ab88"],
  ])("refuses %s without changes", (_name, figure, color) => {
    const concept = new PortrayingConcept();
    concept.setPortrait({ user: "bumba", figure: "short", color: BLUE });
    expect(() => concept.setPortrait({ user: "bumba", figure, color })).toThrow(InvalidPortrait);
    expect(concept._getPortrait({ user: "bumba" })).toEqual([{ figure: "short", color: BLUE }]);
  });

  test("saves every change through persistence and restores it", () => {
    const saved: unknown[] = [];
    const concept = new PortrayingConcept({ persistence: { initial: undefined, save: (state) => saved.push(state) } });
    concept.setPortrait({ user: "keti", figure: "bun", color: ORANGE });
    const restored = new PortrayingConcept({ persistence: { initial: saved.at(-1) as any, save: () => {} } });
    expect(restored._getPortrait({ user: "keti" })).toEqual([{ figure: "bun", color: ORANGE }]);
  });

  test("drops saved portraits from an older catalogue, keeping valid ones", () => {
    const initial = {
      portraits: [
        { owner: "keti", emoji: "\u{1F9D7}", color: "#cfe0ff" },
        { owner: "bumba", figure: "long", color: BLUE },
      ],
    };
    const restored = new PortrayingConcept({ persistence: { initial: initial as any, save: () => {} } });
    expect(restored._getPortrait({ user: "keti" })).toEqual([]);
    expect(restored._getPortrait({ user: "bumba" })).toEqual([{ figure: "long", color: BLUE }]);
  });
});

describe("figure catalogue", () => {
  test("has each hairstyle with and without glasses", () => {
    expect(PORTRAIT_FIGURES.size).toBe(HAIRSTYLES.length * 2);
    for (const style of HAIRSTYLES) {
      expect(figureParts(figureId(style.id, false))).toEqual({ hairstyle: style.id, glasses: false });
      expect(figureParts(figureId(style.id, true))).toEqual({ hairstyle: style.id, glasses: true });
    }
    expect(figureParts("mohawk")).toBeNull();
  });

  test("the palette has distinct hex colors, each with a tint", () => {
    expect(new Set(PORTRAIT_COLORS).size).toBe(PORTRAIT_COLORS.length);
    for (const { color, tint } of PORTRAIT_PALETTE) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
      expect(tintOf(color)).toBe(tint);
    }
  });

  test("default portraits are valid and stable per username", () => {
    for (const name of ["keti", "bumba", "ana", "dato", "", "ნინო"]) {
      const portrait = defaultPortrait(name);
      expect(PORTRAIT_FIGURES.has(portrait.figure)).toBe(true);
      expect(PORTRAIT_COLORS).toContain(portrait.color);
      expect(defaultPortrait(name)).toEqual(portrait);
    }
  });
});
