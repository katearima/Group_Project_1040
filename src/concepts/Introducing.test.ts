import { describe, expect, test } from "bun:test";
import { type IntroductionFields, IntroducingConcept, InvalidIntroduction } from "./Introducing.ts";

function intro(overrides: Partial<IntroductionFields> = {}): IntroductionFields {
  return {
    pronouns: "she/her",
    languages: ["English", "Georgian"],
    linkedin: "",
    github: "https://github.com/keti",
    website: "",
    prompts: [{ prompt: "ask-me-about", answer: "robot arms" }],
    commitment: "PART_TIME",
    start: "THIS_SEMESTER",
    stage: "PROTOTYPE",
    ...overrides,
  };
}

describe("IntroducingConcept", () => {
  test("constructs with no arguments and has zero runtime arity", () => {
    expect(IntroducingConcept.length).toBe(0);
    expect(new IntroducingConcept()._getIntroduction({ user: "keti" })).toEqual([]);
  });

  test("sets an introduction, trimming text, then replaces it whole", () => {
    const concept = new IntroducingConcept();
    expect(concept.setIntroduction({ user: "keti", ...intro({ pronouns: " she/her ", languages: [" English "] }) })).toEqual({});
    expect(concept._getIntroduction({ user: "keti" })).toEqual([intro({ languages: ["English"] })]);
    const next = intro({
      prompts: [{ prompt: "ideal-teammate", answer: "Someone who ships" }],
      commitment: "NONE",
      start: "NONE",
      stage: "NONE",
      github: "",
      linkedin: "https://www.linkedin.com/in/keti",
    });
    concept.setIntroduction({ user: "keti", ...next });
    expect(concept._getIntroduction({ user: "keti" })).toEqual([next]);
  });

  test.each([
    ["an http link", { website: "http://example.com" }],
    ["LinkedIn on another site", { linkedin: "https://example.com/in/keti" }],
    ["GitHub on a look-alike host", { github: "https://github.com.evil.io/keti" }],
    ["a link that is not a URL", { website: "my site" }],
    ["a repeated prompt", { prompts: [{ prompt: "ask-me-about", answer: "a" }, { prompt: "ask-me-about", answer: "b" }] }],
    ["an unknown prompt", { prompts: [{ prompt: "favorite-color", answer: "blue" }] }],
    ["an empty answer", { prompts: [{ prompt: "ask-me-about", answer: "   " }] }],
    ["a long answer", { prompts: [{ prompt: "ask-me-about", answer: "x".repeat(301) }] }],
    ["four prompts", { prompts: ["ask-me-about", "proud-project", "ideal-teammate", "happiest-when"].map((prompt) => ({ prompt, answer: "a" })) }],
    ["long pronouns", { pronouns: "x".repeat(31) }],
    ["nine languages", { languages: Array.from({ length: 9 }, (_, index) => `L${index}`) }],
    ["an empty language", { languages: ["English", " "] }],
    ["an unknown commitment", { commitment: "WEEKENDS" as never }],
    ["an unknown stage", { stage: "SERIES_A" as never }],
    ["an array as commitment", { commitment: ["PART_TIME"] as never }],
    ["an array as start time", { start: ["NONE"] as never }],
    ["an array as stage", { stage: ["PROTOTYPE"] as never }],
  ])("refuses %s without changes", (_name, overrides) => {
    const concept = new IntroducingConcept();
    concept.setIntroduction({ user: "bumba", ...intro() });
    expect(() => concept.setIntroduction({ user: "bumba", ...intro(overrides) })).toThrow(InvalidIntroduction);
    expect(concept._getIntroduction({ user: "bumba" })).toEqual([intro()]);
  });

  test("saves every change through persistence and restores it", () => {
    const saved: unknown[] = [];
    const concept = new IntroducingConcept({ persistence: { initial: undefined, save: (state) => saved.push(state) } });
    concept.setIntroduction({ user: "keti", ...intro() });
    const restored = new IntroducingConcept({ persistence: { initial: saved.at(-1) as any, save: () => {} } });
    expect(restored._getIntroduction({ user: "keti" })).toEqual([intro()]);
  });

  test("answers copies, so callers cannot change stored state", () => {
    const concept = new IntroducingConcept();
    concept.setIntroduction({ user: "keti", ...intro() });
    concept._getIntroduction({ user: "keti" })[0]!.languages.push("French");
    expect(concept._getIntroduction({ user: "keti" })[0]!.languages).toEqual(["English", "Georgian"]);
  });
});
