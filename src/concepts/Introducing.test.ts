import { describe, expect, test } from "bun:test";
import {
  type IntroductionFields,
  IntroducingConcept,
  InvalidIntroduction,
  InvalidPitchDetails,
  type PitchDetails,
} from "./Introducing.ts";

const NO_PITCH: PitchDetails = { problem: "", solution: "", traction: "", teamSize: 0, rolesOpen: [], deckLink: "" };

function pitch(overrides: Partial<PitchDetails> = {}): PitchDetails {
  return {
    problem: "Small farms overwater.",
    solution: "Cheap soil sensors.",
    traction: "3 pilot farms",
    teamSize: 2,
    rolesOpen: ["iOS engineer"],
    deckLink: "https://docs.google.com/presentation/d/abc",
    ...overrides,
  };
}

/** What a read answers: the introduction with the given pitch details. */
const read = (fields: IntroductionFields, details: PitchDetails = NO_PITCH) => ({ ...fields, ...details });

function intro(overrides: Partial<IntroductionFields> = {}): IntroductionFields {
  return {
    pronouns: "she/her",
    languages: ["English", "Georgian"],
    linkedin: "",
    github: "https://github.com/keti",
    website: "",
    prompts: [{ prompt: "ask-me-about", answer: "robot arms" }],
    favorites: [{ favorite: "song", answer: "Can't Tell Me Nothing by Kanye West" }],
    commitment: "PART_TIME",
    start: "THIS_SEMESTER",
    stage: "PROTOTYPE",
    workMode: "HYBRID",
    compensation: "EQUITY",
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
    expect(concept._getIntroduction({ user: "keti" })).toEqual([read(intro({ languages: ["English"] }))]);
    const next = intro({
      prompts: [{ prompt: "ideal-teammate", answer: "Someone who ships" }],
      commitment: "NONE",
      start: "NONE",
      stage: "NONE",
      github: "",
      linkedin: "https://www.linkedin.com/in/keti",
    });
    concept.setIntroduction({ user: "keti", ...next });
    expect(concept._getIntroduction({ user: "keti" })).toEqual([read(next)]);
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
    ["a repeated favorite", { favorites: [{ favorite: "food", answer: "steak" }, { favorite: "food", answer: "sushi" }] }],
    ["an unknown favorite", { favorites: [{ favorite: "color", answer: "blue" }] }],
    ["an empty favorite", { favorites: [{ favorite: "food", answer: "  " }] }],
    ["a long favorite", { favorites: [{ favorite: "food", answer: "x".repeat(81) }] }],
    ["four favorites", { favorites: ["song", "food", "artist", "drink"].map((favorite) => ({ favorite, answer: "a" })) }],
    ["long pronouns", { pronouns: "x".repeat(31) }],
    ["nine languages", { languages: Array.from({ length: 9 }, (_, index) => `L${index}`) }],
    ["an empty language", { languages: ["English", " "] }],
    ["an unknown commitment", { commitment: "WEEKENDS" as never }],
    ["an unknown stage", { stage: "SERIES_A" as never }],
    ["an array as commitment", { commitment: ["PART_TIME"] as never }],
    ["an array as start time", { start: ["NONE"] as never }],
    ["an array as stage", { stage: ["PROTOTYPE"] as never }],
    ["an unknown work mode", { workMode: "ON_MARS" as never }],
    ["an unknown compensation", { compensation: "SNACKS" as never }],
  ])("refuses %s without changes", (_name, overrides) => {
    const concept = new IntroducingConcept();
    concept.setIntroduction({ user: "bumba", ...intro() });
    expect(() => concept.setIntroduction({ user: "bumba", ...intro(overrides) })).toThrow(InvalidIntroduction);
    expect(concept._getIntroduction({ user: "bumba" })).toEqual([read(intro())]);
  });

  test("keeps up to three favorites in the chosen order, trimmed", () => {
    const concept = new IntroducingConcept();
    const favorites = [
      { favorite: "song", answer: " Can't Tell Me Nothing by Kanye " },
      { favorite: "food", answer: "steak" },
      { favorite: "artist", answer: "Kanye" },
    ];
    concept.setIntroduction({ user: "keti", ...intro({ favorites }) });
    expect(concept._getIntroduction({ user: "keti" })[0]!.favorites).toEqual([
      { favorite: "song", answer: "Can't Tell Me Nothing by Kanye" },
      { favorite: "food", answer: "steak" },
      { favorite: "artist", answer: "Kanye" },
    ]);
  });

  test("pitch details and the introduction are written separately and keep each other", () => {
    const concept = new IntroducingConcept();
    concept.setPitchDetails({ user: "bumba", ...pitch({ problem: "  Small farms overwater.  ", rolesOpen: [" iOS engineer "] }) });
    expect(concept._getIntroduction({ user: "bumba" })).toEqual([
      read(
        {
          pronouns: "",
          languages: [],
          linkedin: "",
          github: "",
          website: "",
          prompts: [],
          favorites: [],
          commitment: "NONE",
          start: "NONE",
          stage: "NONE",
          workMode: "NONE",
          compensation: "NONE",
        },
        pitch(),
      ),
    ]);
    concept.setIntroduction({ user: "bumba", ...intro() });
    expect(concept._getIntroduction({ user: "bumba" })).toEqual([read(intro(), pitch())]);
    concept.setPitchDetails({ user: "bumba", ...NO_PITCH });
    expect(concept._getIntroduction({ user: "bumba" })).toEqual([read(intro())]);
  });

  test.each([
    ["a long problem", { problem: "x".repeat(401) }],
    ["a long traction", { traction: "x".repeat(401) }],
    ["a negative team size", { teamSize: -1 }],
    ["a fractional team size", { teamSize: 1.5 }],
    ["a huge team", { teamSize: 51 }],
    ["five roles", { rolesOpen: ["a", "b", "c", "d", "e"] }],
    ["an empty role", { rolesOpen: [" "] }],
    ["a long role", { rolesOpen: ["x".repeat(41)] }],
    ["an http deck", { deckLink: "http://example.com/deck" }],
    ["a deck that is not a URL", { deckLink: "my deck" }],
  ])("refuses pitch details with %s without changes", (_name, overrides) => {
    const concept = new IntroducingConcept();
    concept.setPitchDetails({ user: "bumba", ...pitch() });
    expect(() => concept.setPitchDetails({ user: "bumba", ...pitch(overrides) })).toThrow(InvalidPitchDetails);
    expect(concept._getIntroduction({ user: "bumba" })[0]).toMatchObject(pitch());
  });

  test("introductions saved before the new fields existed read them as not stated", () => {
    const { workMode: _w, compensation: _c, favorites: _f, ...old } = intro();
    const concept = new IntroducingConcept({ initial: [{ owner: "keti", ...old }] });
    expect(concept._getIntroduction({ user: "keti" })).toEqual([
      read(intro({ workMode: "NONE", compensation: "NONE", favorites: [] })),
    ]);
  });

  test("saves every change through persistence and restores it", () => {
    const saved: unknown[] = [];
    const concept = new IntroducingConcept({ persistence: { initial: undefined, save: (state) => saved.push(state) } });
    concept.setIntroduction({ user: "keti", ...intro() });
    const restored = new IntroducingConcept({ persistence: { initial: saved.at(-1) as any, save: () => {} } });
    expect(restored._getIntroduction({ user: "keti" })).toEqual([read(intro())]);
  });

  test("answers copies, so callers cannot change stored state", () => {
    const concept = new IntroducingConcept();
    concept.setIntroduction({ user: "keti", ...intro() });
    concept._getIntroduction({ user: "keti" })[0]!.languages.push("French");
    expect(concept._getIntroduction({ user: "keti" })[0]!.languages).toEqual(["English", "Georgian"]);
  });
});
