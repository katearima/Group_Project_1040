import { describe, expect, test } from "bun:test";
import { type FitProfile, matchReasons } from "./reasons.ts";

const person = (overrides: Partial<FitProfile>): FitProfile => ({
  role: "BUILDER",
  name: "Someone Else",
  university: "",
  location: "",
  skills: [],
  interests: [],
  neededSkills: [],
  availability: 3,
  ...overrides,
});

describe("matchReasons", () => {
  test("names the needed skills a builder has, using aliases", () => {
    const founder = person({ role: "FOUNDER", name: "Nino Beridze", neededSkills: ["Embedded systems", "JavaScript", "Figma"] });
    const builder = person({ skills: ["embedded systems", "js"] });
    expect(matchReasons(builder, founder)[0]).toBe("You have Embedded systems and JavaScript, which Nino needs");
  });

  test("counts when more than two needs are covered, and tells founders what a builder brings", () => {
    const founder = person({ role: "BOTH", name: "Nino", neededSkills: ["Python", "React", "Figma", "PCB design"] });
    const builder = person({ name: "Levan B.", skills: ["Python", "React", "Figma"] });
    expect(matchReasons(builder, founder)[0]).toBe("You have 3 of the 4 skills Nino needs");
    expect(matchReasons(founder, builder)[0]).toBe("Levan has 3 of the 4 skills you need");
  });

  test("falls back to related skills, then to nothing", () => {
    const founder = person({ role: "FOUNDER", name: "Nino", neededSkills: ["PCB design"] });
    expect(matchReasons(person({ skills: ["Embedded systems"] }), founder)).toEqual([
      "You have skills related to what Nino needs",
    ]);
    expect(matchReasons(person({ skills: ["Figma"] }), founder)).toEqual([]);
  });

  test("shared skills skip ones a need already named", () => {
    const founder = person({ role: "FOUNDER", name: "Nino", skills: ["Python", "Figma"], neededSkills: ["Python"] });
    const builder = person({ skills: ["Python", "Figma"] });
    expect(matchReasons(builder, founder)).toEqual(["You have Python, which Nino needs", "You both know Figma"]);
  });

  test("interests: the same ones first, otherwise the same area", () => {
    const viewer = person({ interests: ["Climate tech", "Music"] });
    expect(matchReasons(viewer, person({ interests: ["climate", "music", "Fintech"] }))).toEqual(["You're both into Climate and Music"]);
    expect(matchReasons(viewer, person({ interests: ["Agriculture"] }))).toEqual(["You both care about climate & energy"]);
  });

  test("campus, place, and hours, strongest reasons first and at most four", () => {
    const viewer = person({ university: "MIT", location: "MIT campus", availability: 13, skills: ["Python"], interests: ["Music"] });
    const candidate = person({ university: " mit ", location: "MIT Campus", availability: 11, skills: ["Python"], interests: ["Music"] });
    expect(matchReasons(viewer, candidate, 10)).toEqual([
      "You both know Python",
      "You're both into Music",
      "You're both at mit",
      "You're both near MIT Campus",
      "You both give 11–15 hours a week",
    ]);
    expect(matchReasons(viewer, candidate)).toHaveLength(4);
  });

  test("the lowest hour range and an empty location are not reasons", () => {
    const viewer = person({ location: "", availability: 2 });
    expect(matchReasons(viewer, person({ location: "", availability: 4, university: "Tufts" }))).toEqual([]);
  });
});
