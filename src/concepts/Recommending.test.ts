import { describe, expect, test } from "bun:test";
import {
  DeactivateRecommendationNotFound,
  greatCircleKm,
  InterestRecommendationNotFound,
  InvalidPreferences,
  InvalidRecommendationData,
  NotInFeed,
  NotSaved,
  PassRecommendationNotFound,
  RecommendationAlreadyDecided,
  RecommendingConcept,
  SelfRecommendation,
  WEIGHTS,
  type RecommendationData,
} from "./Recommending.ts";

const MIT = { latitude: 42.3601, longitude: -71.0942 };
const BU = { latitude: 42.3505, longitude: -71.1054 };

function data(overrides: Partial<RecommendationData> = {}): RecommendationData {
  return {
    skills: [],
    neededSkills: [],
    interests: [],
    university: "MIT",
    ...MIT,
    availability: 10,
    ...overrides,
  };
}

function refresh(
  c: RecommendingConcept,
  viewer: string,
  candidate: string,
  viewerData: RecommendationData = data(),
  candidateData: RecommendationData = data(),
) {
  return c.refreshRecommendation({
    viewer,
    candidate,
    viewerSkills: viewerData.skills,
    viewerNeededSkills: viewerData.neededSkills,
    viewerInterests: viewerData.interests,
    viewerUniversity: viewerData.university,
    viewerLatitude: viewerData.latitude,
    viewerLongitude: viewerData.longitude,
    viewerAvailability: viewerData.availability,
    candidateSkills: candidateData.skills,
    candidateNeededSkills: candidateData.neededSkills,
    candidateInterests: candidateData.interests,
    candidateUniversity: candidateData.university,
    candidateLatitude: candidateData.latitude,
    candidateLongitude: candidateData.longitude,
    candidateAvailability: candidateData.availability,
  });
}

/** The weighted score for these factor values; an omitted factor is 1. */
function weighted(factors: Partial<Record<keyof typeof WEIGHTS, number>>): number {
  let total = 0;
  for (const [name, weight] of Object.entries(WEIGHTS)) {
    total += weight * (factors[name as keyof typeof WEIGHTS] ?? 1);
  }
  return total;
}

function prefs(
  c: RecommendingConcept,
  user: string,
  p: {
    skills?: string[];
    interests?: string[];
    universities?: string[];
    distance?: number | null;
    availability?: number | null;
  } = {},
) {
  return c.setPreferences({
    user,
    skills: p.skills ?? [],
    interests: p.interests ?? [],
    universities: p.universities ?? [],
    distance: p.distance,
    availability: p.availability,
  });
}

describe("RecommendingConcept construction", () => {
  test("constructs with no arguments and has zero runtime arity", () => {
    expect(RecommendingConcept.length).toBe(0);
    expect(new RecommendingConcept()._getFeed({ viewer: "keti" })).toEqual([]);
  });
});

describe("setPreferences", () => {
  test("creates, replaces, and clears omitted numbers", () => {
    const c = new RecommendingConcept();
    expect(c._getPreferences({ user: "keti" })).toEqual([]);
    expect(prefs(c, "keti", { skills: ["Go"], distance: 5, availability: 10 })).toEqual({});
    expect(c._getPreferences({ user: "keti" })).toEqual([
      { skills: ["Go"], interests: [], universities: [], distance: 5, availability: 10 },
    ]);
    prefs(c, "keti", { interests: ["travel"], distance: null });
    expect(c._getPreferences({ user: "keti" })).toEqual([
      { skills: [], interests: ["travel"], universities: [] },
    ]);
  });

  test("accepts zero numbers", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { distance: 0, availability: 0 });
    expect(c._getPreferences({ user: "keti" })[0]).toMatchObject({ distance: 0, availability: 0 });
  });

  test.each([
    ["negative distance", { distance: -1 }],
    ["negative availability", { availability: -0.5 }],
    ["blank skill", { skills: ["  "] }],
    ["empty interest", { interests: [""] }],
    ["blank university", { universities: ["MIT", " "] }],
  ])("refuses %s without changes", (_label, p) => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { skills: ["Go"] });
    expect(() => prefs(c, "keti", p)).toThrow(InvalidPreferences);
    expect(c._getPreferences({ user: "keti" })).toEqual([
      { skills: ["Go"], interests: [], universities: [] },
    ]);
  });
});

describe("rescoring saved recommendations at startup", () => {
  const saved = (score: number, status: "AVAILABLE" | "PASSED" = "AVAILABLE", eligible = true) => ({
    viewer: "keti",
    candidate: "bumba",
    score,
    status,
    eligible,
  });

  test("recomputes old scores from current data, keeping status and eligibility, and saves once", () => {
    const saves: unknown[] = [];
    const people: Record<string, RecommendationData> = {
      keti: data({ skills: ["Vue"] }),
      bumba: data({ neededSkills: ["React"] }),
    };
    const c = new RecommendingConcept({
      persistence: {
        initial: { preferences: [], recommendations: [saved(0.2, "PASSED", false)] },
        save: (snapshot) => saves.push(snapshot),
      },
      currentData: (user) => people[user],
    });
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })).toEqual([
      { score: weighted({ skills: 0.5 }), status: "PASSED", eligible: false },
    ]);
    expect(saves).toHaveLength(1);
  });

  test("leaves pairs without current data, and saves nothing when no score changes", () => {
    const saves: unknown[] = [];
    const c = new RecommendingConcept({
      persistence: { initial: { preferences: [], recommendations: [saved(0.3)] }, save: (s) => saves.push(s) },
      currentData: (user) => (user === "keti" ? data() : undefined),
    });
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })[0]!.score).toBe(0.3);
    expect(saves).toHaveLength(0);
    new RecommendingConcept({
      persistence: { initial: { preferences: [], recommendations: [saved(1)] }, save: (s) => saves.push(s) },
      currentData: () => data(),
    });
    expect(saves).toHaveLength(0);
  });
});

describe("startup decisions", () => {
  const saved = (score: number, status: "AVAILABLE" | "SEE_LATER" | "PASSED" = "AVAILABLE") => ({
    viewer: "keti",
    candidate: "bumba",
    score,
    status,
    eligible: true,
  });

  test("open recommendations the viewer already decided on take that decision, and save once", () => {
    const saves: unknown[] = [];
    const rows = [
      saved(0.5, "AVAILABLE"),
      { ...saved(0.4, "SEE_LATER"), candidate: "ana" },
      { ...saved(0.3, "AVAILABLE"), candidate: "lena" },
      { ...saved(0.2, "PASSED"), candidate: "mo" },
    ];
    const decisions: Record<string, "INTERESTED" | "PASSED"> = { bumba: "INTERESTED", ana: "PASSED", mo: "INTERESTED" };
    const c = new RecommendingConcept({
      persistence: { initial: { preferences: [], recommendations: rows }, save: (s) => saves.push(s) },
      decided: (_viewer, candidate) => decisions[candidate],
    });
    const status = (candidate: string) => c._recommendation({ viewer: "keti", candidate })[0]!.status;
    expect(status("bumba")).toBe("INTERESTED");
    expect(status("ana")).toBe("PASSED");
    expect(status("lena")).toBe("AVAILABLE");
    // A closed recommendation keeps its status.
    expect(status("mo")).toBe("PASSED");
    expect(c._getFeed({ viewer: "keti" })).toEqual([{ candidate: "lena", score: 0.3 }]);
    expect(c._getSeeLater({ viewer: "keti" })).toEqual([]);
    expect(saves).toHaveLength(1);
  });

  test("saves nothing when no open recommendation was decided", () => {
    const saves: unknown[] = [];
    new RecommendingConcept({
      persistence: { initial: { preferences: [], recommendations: [saved(0.5)] }, save: (s) => saves.push(s) },
      decided: () => undefined,
    });
    expect(saves).toHaveLength(0);
  });
});

describe("refreshRecommendation", () => {
  test("creates an AVAILABLE eligible recommendation with full score by default", () => {
    const c = new RecommendingConcept();
    expect(refresh(c, "keti", "bumba")).toEqual({ score: 1 });
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })).toEqual([
      { score: 1, status: "AVAILABLE", eligible: true },
    ]);
    expect(c._recommendation({ viewer: "bumba", candidate: "keti" })).toEqual([]);
  });

  test("refuses self-recommendation and invalid data without changes", () => {
    const c = new RecommendingConcept();
    expect(() => refresh(c, "keti", "keti")).toThrow(SelfRecommendation);
    expect(() => refresh(c, "keti", "bumba", data({ latitude: 91 }))).toThrow(
      InvalidRecommendationData,
    );
    expect(() => refresh(c, "keti", "bumba", data(), data({ skills: [" "] }))).toThrow(
      InvalidRecommendationData,
    );
    expect(() => refresh(c, "keti", "bumba", data(), data({ neededSkills: [""] }))).toThrow(
      InvalidRecommendationData,
    );
    expect(() => refresh(c, "keti", "bumba", data(), data({ availability: -1 }))).toThrow(
      InvalidRecommendationData,
    );
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })).toEqual([]);
  });

  test("an empty university is valid data", () => {
    const c = new RecommendingConcept();
    expect(refresh(c, "keti", "bumba", data(), data({ university: "" }))).toEqual({ score: 1 });
  });

  test("updates the score, keeps the status, and re-enables eligibility", () => {
    const c = new RecommendingConcept();
    refresh(c, "keti", "bumba");
    c.markPassed({ viewer: "keti", candidate: "bumba" });
    c.deactivateRecommendation({ viewer: "keti", candidate: "bumba" });
    prefs(c, "keti", { universities: ["BU"] });
    expect(refresh(c, "keti", "bumba")).toEqual({ score: 0.9 });
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })).toEqual([
      { score: 0.9, status: "PASSED", eligible: true },
    ]);
    expect(c._getFeed({ viewer: "keti" })).toEqual([]);
  });
});

describe("score factors", () => {
  test("weights add up to 1, with skills weighing most", () => {
    const weights = Object.values(WEIGHTS);
    expect(weights.reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1, 10);
    expect(Math.max(...weights)).toBe(WEIGHTS.skills);
  });

  test("prose example: interests 0.5 and proximity 0.5", () => {
    const c = new RecommendingConcept();
    // interests 0.5: one of two preferred interests found.
    // proximity 0.5: preferred distance is twice the actual distance.
    const distance = greatCircleKm(MIT.latitude, MIT.longitude, BU.latitude, BU.longitude);
    prefs(c, "keti", { interests: ["travel", "data"], distance: distance * 2 });
    const { score } = refresh(
      c,
      "keti",
      "bumba",
      data(),
      data({ interests: ["Travel"], ...BU }),
    );
    expect(score).toBeCloseTo(weighted({ interests: 0.5, proximity: 0.5 }), 6);
  });

  test("a side that wants no skills is left out of the skills factor", () => {
    const c = new RecommendingConcept();
    prefs(c, "bumba", { skills: ["software engineering", "design"] });
    // Only bumba wants skills: 2 wanted, keti has 1 ("design" is not in the catalogue) → 0.5.
    const { score } = refresh(
      c,
      "keti",
      "bumba",
      data({ skills: [" Software Engineering "] }),
      data(),
    );
    expect(score).toBeCloseTo(weighted({ skills: 0.5 }), 6);
  });

  test("normalization trims, ignores case, counts duplicates once, and credits related skills", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { skills: ["Go", " go ", "Rust"] });
    // Wanted {go, rust}; the candidate has go (1) and, for rust, another language (0.5) → 0.75.
    const { score } = refresh(c, "keti", "bumba", data(), data({ skills: ["GO", "go"] }));
    expect(score).toBeCloseTo(weighted({ skills: 0.75 }), 6);
  });

  test("aliases count as their catalogue entry", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { skills: ["JavaScript"] });
    expect(refresh(c, "keti", "bumba", data(), data({ skills: [" js "] })).score).toBe(1);
  });

  test("a founder's needed skills drive the skills factor, from both viewers", () => {
    const c = new RecommendingConcept();
    const founder = data({ skills: ["Sales"], neededSkills: ["iOS development", "Machine learning"] });
    const builder = data({ skills: ["ios", "Python"] });
    // iOS covered (1), machine learning not, nor anything from its group (0) → 0.5.
    expect(refresh(c, "builder", "founder", builder, founder).score).toBeCloseTo(weighted({ skills: 0.5 }), 6);
    expect(refresh(c, "founder", "builder", founder, builder).score).toBeCloseTo(weighted({ skills: 0.5 }), 6);
  });

  test("needed skills and preferred skills are wanted together", () => {
    const c = new RecommendingConcept();
    prefs(c, "founder", { skills: ["Sales"] });
    const founder = data({ neededSkills: ["React"] });
    // React: the builder has Vue, a related skill (0.5); Sales: covered (1) → 0.75.
    const builder = data({ skills: ["Vue", "Sales"] });
    expect(refresh(c, "founder", "builder", founder, builder).score).toBeCloseTo(weighted({ skills: 0.75 }), 6);
  });

  test("co-founders: both directions count when both sides need skills", () => {
    const c = new RecommendingConcept();
    const a = data({ skills: ["React"], neededSkills: ["Sales"] });
    expect(refresh(c, "a", "b", a, data({ skills: ["Sales"], neededSkills: ["React"] })).score).toBe(1);
    // b needs Figma, which a lacks: directions 1 and 0 → 0.5.
    expect(refresh(c, "a", "c", a, data({ skills: ["Sales"], neededSkills: ["Figma"] })).score).toBeCloseTo(
      weighted({ skills: 0.5 }),
      6,
    );
  });

  test("interests fall back to the viewer's own interests, then to 1", () => {
    const c = new RecommendingConcept();
    let { score } = refresh(
      c,
      "keti",
      "bumba",
      data({ interests: ["hiking", "chess"] }),
      data({ interests: ["hiking"] }),
    );
    expect(score).toBeCloseTo(weighted({ interests: 0.5 }), 6);
    ({ score } = refresh(c, "keti", "ana", data({ interests: [] }), data({ interests: ["x"] })));
    expect(score).toBe(1);
  });

  test("university matches only a preferred one, normalized", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { universities: ["MIT", "Harvard"] });
    expect(refresh(c, "keti", "a", data(), data({ university: " mit " })).score).toBe(1);
    expect(refresh(c, "keti", "b", data(), data({ university: "BU" })).score).toBeCloseTo(
      weighted({ university: 0 }),
      6,
    );
  });

  test("availability is a capped ratio; zero minimum gives 1", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { availability: 20 });
    expect(refresh(c, "keti", "a", data(), data({ availability: 5 })).score).toBeCloseTo(
      weighted({ availability: 0.25 }),
      6,
    );
    expect(refresh(c, "keti", "b", data(), data({ availability: 40 })).score).toBe(1);
    prefs(c, "keti", { availability: 0 });
    expect(refresh(c, "keti", "a", data(), data({ availability: 0 })).score).toBe(1);
  });

  test("proximity decays linearly and floors at 0; zero distance preference is exact", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { distance: 1 });
    expect(refresh(c, "keti", "far", data(), data({ latitude: 0, longitude: 0 })).score).toBeCloseTo(
      weighted({ proximity: 0 }),
      6,
    );
    prefs(c, "keti", { distance: 0 });
    expect(refresh(c, "keti", "same", data(), data()).score).toBe(1);
    expect(refresh(c, "keti", "near", data(), data(BU)).score).toBeCloseTo(weighted({ proximity: 0 }), 6);
  });

  test("great-circle distance on a 6371 km sphere", () => {
    expect(greatCircleKm(0, 0, 0, 0)).toBe(0);
    // A quarter of the equator.
    expect(greatCircleKm(0, 0, 0, 90)).toBeCloseTo((Math.PI / 2) * 6371, 6);
    // Pole to pole.
    expect(greatCircleKm(90, 0, -90, 0)).toBeCloseTo(Math.PI * 6371, 6);
  });
});

describe("status actions and feed", () => {
  test("feed lists eligible AVAILABLE recommendations, highest score first, ties oldest first", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { universities: ["MIT"] });
    refresh(c, "keti", "low", data(), data({ university: "BU" }));
    refresh(c, "keti", "first", data(), data());
    refresh(c, "keti", "second", data(), data());
    refresh(c, "bumba", "keti");
    expect(c._getFeed({ viewer: "keti" })).toEqual([
      { candidate: "first", score: 1 },
      { candidate: "second", score: 1 },
      { candidate: "low", score: 0.9 },
    ]);
    expect(c._getFeed({ viewer: "nobody" })).toEqual([]);
  });

  test("seeLater hides until a new session; refused when not in the feed", () => {
    const c = new RecommendingConcept();
    refresh(c, "keti", "bumba");
    expect(c.seeLater({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c._getFeed({ viewer: "keti" })).toEqual([]);
    expect(() => c.seeLater({ viewer: "keti", candidate: "bumba" })).toThrow(NotInFeed);
    expect(() => c.seeLater({ viewer: "keti", candidate: "nobody" })).toThrow(NotInFeed);
    expect(c.startNewSession({ viewer: "keti" })).toEqual({});
    expect(c._getFeed({ viewer: "keti" })).toEqual([{ candidate: "bumba", score: 1 }]);
    c.deactivateRecommendation({ viewer: "keti", candidate: "bumba" });
    expect(() => c.seeLater({ viewer: "keti", candidate: "bumba" })).toThrow(NotInFeed);
  });

  test("_getSeeLater lists eligible SEE_LATER by score, and returnToFeed restores one candidate", () => {
    const c = new RecommendingConcept();
    prefs(c, "keti", { universities: ["MIT"] });
    refresh(c, "keti", "low", data(), data({ university: "BU" }));
    refresh(c, "keti", "first", data(), data());
    refresh(c, "keti", "second", data(), data());
    c.seeLater({ viewer: "keti", candidate: "low" });
    c.seeLater({ viewer: "keti", candidate: "first" });
    c.seeLater({ viewer: "keti", candidate: "second" });
    expect(c._getSeeLater({ viewer: "keti" })).toEqual([
      { candidate: "first", score: 1 },
      { candidate: "second", score: 1 },
      { candidate: "low", score: 0.9 },
    ]);
    expect(c._getSeeLater({ viewer: "nobody" })).toEqual([]);

    // Deactivating hides from _getSeeLater and blocks returnToFeed.
    c.deactivateRecommendation({ viewer: "keti", candidate: "second" });
    expect(c._getSeeLater({ viewer: "keti" })).toEqual([
      { candidate: "first", score: 1 },
      { candidate: "low", score: 0.9 },
    ]);
    expect(() => c.returnToFeed({ viewer: "keti", candidate: "second" })).toThrow(NotSaved);

    // Restoring one candidate returns only that candidate to the feed.
    expect(c.returnToFeed({ viewer: "keti", candidate: "first" })).toEqual({});
    expect(c._getSeeLater({ viewer: "keti" })).toEqual([{ candidate: "low", score: 0.9 }]);
    expect(c._getFeed({ viewer: "keti" })).toEqual([{ candidate: "first", score: 1 }]);
    expect(() => c.returnToFeed({ viewer: "keti", candidate: "first" })).toThrow(NotSaved);
    expect(() => c.returnToFeed({ viewer: "keti", candidate: "nobody" })).toThrow(NotSaved);
  });

  test("startNewSession only restores SEE_LATER for that viewer", () => {
    const c = new RecommendingConcept();
    refresh(c, "keti", "a");
    refresh(c, "keti", "b");
    refresh(c, "ana", "a");
    c.seeLater({ viewer: "keti", candidate: "a" });
    c.seeLater({ viewer: "ana", candidate: "a" });
    c.markPassed({ viewer: "keti", candidate: "b" });
    c.startNewSession({ viewer: "keti" });
    expect(c._recommendation({ viewer: "keti", candidate: "a" })[0]!.status).toBe("AVAILABLE");
    expect(c._recommendation({ viewer: "keti", candidate: "b" })[0]!.status).toBe("PASSED");
    expect(c._recommendation({ viewer: "ana", candidate: "a" })[0]!.status).toBe("SEE_LATER");
    expect(c.startNewSession({ viewer: "nobody" })).toEqual({});
  });

  test("markPassed works from any status and repeats", () => {
    const c = new RecommendingConcept();
    expect(() => c.markPassed({ viewer: "keti", candidate: "bumba" })).toThrow(
      PassRecommendationNotFound,
    );
    refresh(c, "keti", "bumba");
    c.markInterested({ viewer: "keti", candidate: "bumba" });
    expect(c.markPassed({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c.markPassed({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })[0]!.status).toBe("PASSED");
  });

  test("markInterested from AVAILABLE or SEE_LATER only", () => {
    const c = new RecommendingConcept();
    expect(() => c.markInterested({ viewer: "keti", candidate: "bumba" })).toThrow(
      InterestRecommendationNotFound,
    );
    refresh(c, "keti", "bumba");
    refresh(c, "keti", "ana");
    c.seeLater({ viewer: "keti", candidate: "ana" });
    expect(c.markInterested({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c.markInterested({ viewer: "keti", candidate: "ana" })).toEqual({});
    expect(() => c.markInterested({ viewer: "keti", candidate: "bumba" })).toThrow(
      RecommendationAlreadyDecided,
    );
    refresh(c, "keti", "dato");
    c.markPassed({ viewer: "keti", candidate: "dato" });
    expect(() => c.markInterested({ viewer: "keti", candidate: "dato" })).toThrow(
      RecommendationAlreadyDecided,
    );
    expect(c._getFeed({ viewer: "keti" })).toEqual([]);
  });

  test("deactivateRecommendation hides from the feed and repeats", () => {
    const c = new RecommendingConcept();
    expect(() => c.deactivateRecommendation({ viewer: "keti", candidate: "bumba" })).toThrow(
      DeactivateRecommendationNotFound,
    );
    refresh(c, "keti", "bumba");
    expect(c.deactivateRecommendation({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c.deactivateRecommendation({ viewer: "keti", candidate: "bumba" })).toEqual({});
    expect(c._getFeed({ viewer: "keti" })).toEqual([]);
    expect(c._recommendation({ viewer: "keti", candidate: "bumba" })[0]!.eligible).toBe(false);
  });
});
