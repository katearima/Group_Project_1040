import { describe, expect, test } from "bun:test";
import {
  EmptyPitch,
  InvalidProfile,
  InvalidRole,
  InvalidProfileUpdate,
  PitchNotFounder,
  PitchProfileNotFound,
  ProfileAlreadyExists,
  ProfileIncomplete,
  ProfileNotVisible,
  ProfileSettingConcept,
  PublishProfileNotFound,
  RolePitchRequired,
  RoleProfileNotFound,
  UpdateProfileNotFound,
  UpdateWouldUnpublish,
  InvalidNeededSkills,
  NeedsNotFounder,
  NeedsProfileNotFound,
  type ProfileFields,
  type Role,
} from "./ProfileSetting.ts";

function fields(overrides: Partial<ProfileFields> = {}): ProfileFields {
  return {
    name: "Keti A",
    university: "MIT",
    major: "Computer Science",
    graduationYear: 2027,
    skills: ["software engineering"],
    experience: "",
    interests: ["data tools"],
    location: "MIT campus",
    latitude: 42.36,
    longitude: -71.09,
    availability: 10,
    ...overrides,
  };
}

function fresh() {
  let next = 0;
  return new ProfileSettingConcept({ freshProfile: () => `p${++next}` });
}

function create(c: ProfileSettingConcept, user: string, role: Role, overrides: Partial<ProfileFields> = {}) {
  return c.createProfile({ user, role, ...fields(overrides) });
}

describe("ProfileSettingConcept construction", () => {
  test("constructs with no arguments and has zero runtime arity", () => {
    expect(ProfileSettingConcept.length).toBe(0);
    const c = new ProfileSettingConcept();
    expect(c._getVisibleProfiles()).toEqual([]);
  });
});

describe("createProfile", () => {
  test("creates a hidden profile without a pitch and returns its identity", () => {
    const c = fresh();
    expect(create(c, "keti", "BUILDER")).toEqual({ profile: "p1" });
    expect(c._getProfile({ user: "keti" })).toEqual([
      { profile: "p1", role: "BUILDER", ...fields(), displayName: "Keti A.", neededSkills: [], visible: false },
    ]);
    expect(c._getVisibleProfiles()).toEqual([]);
  });

  test("refuses a second profile for the same user without changes", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    const before = c._getProfile({ user: "keti" });
    expect(() => create(c, "keti", "FOUNDER", { name: "Other" })).toThrow(ProfileAlreadyExists);
    expect(c._getProfile({ user: "keti" })).toEqual(before);
  });

  test.each([
    ["zero graduation year", { graduationYear: 0 }],
    ["fractional graduation year", { graduationYear: 2027.5 }],
    ["latitude out of range", { latitude: 91 }],
    ["longitude out of range", { longitude: -181 }],
    ["negative availability", { availability: -1 }],
    ["whitespace skill", { skills: ["ok", "  "] }],
    ["empty interest", { interests: [""] }],
  ])("refuses invalid data: %s", (_label, overrides) => {
    const c = fresh();
    expect(() => create(c, "keti", "BUILDER", overrides as Partial<ProfileFields>)).toThrow(
      InvalidProfile,
    );
    expect(c._getProfile({ user: "keti" })).toEqual([]);
  });

  test("allows draft profiles with empty text and empty sets", () => {
    const c = fresh();
    create(c, "keti", "BUILDER", { name: " ", location: "", skills: [], interests: [] });
    expect(c._getProfile({ user: "keti" })).toHaveLength(1);
  });

  test("accepts boundary coordinates", () => {
    const c = fresh();
    create(c, "keti", "BUILDER", { latitude: -90, longitude: 180 });
    expect(c._getProfile({ user: "keti" })[0]!.latitude).toBe(-90);
  });
});

describe("setStartupPitch", () => {
  test("sets a founder's pitch and repeats successfully", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    expect(c.setStartupPitch({ user: "bumba", pitch: "A data tool" })).toEqual({});
    expect(c.setStartupPitch({ user: "bumba", pitch: "A data tool" })).toEqual({});
    expect(c._getProfile({ user: "bumba" })[0]!.startupPitch).toBe("A data tool");
  });

  test("sets the pitch of a profile that is both founder and builder", () => {
    const c = fresh();
    create(c, "bumba", "BOTH");
    expect(c.setStartupPitch({ user: "bumba", pitch: "A data tool" })).toEqual({});
    expect(c._getProfile({ user: "bumba" })[0]!.startupPitch).toBe("A data tool");
  });

  test("refuses missing profile, builders, and empty pitches", () => {
    const c = fresh();
    expect(() => c.setStartupPitch({ user: "nobody", pitch: "x" })).toThrow(PitchProfileNotFound);
    create(c, "keti", "BUILDER");
    expect(() => c.setStartupPitch({ user: "keti", pitch: "x" })).toThrow(PitchNotFounder);
    create(c, "bumba", "FOUNDER");
    expect(() => c.setStartupPitch({ user: "bumba", pitch: "   " })).toThrow(EmptyPitch);
    expect(c._getProfile({ user: "keti" })[0]!.startupPitch).toBeUndefined();
    expect(c._getProfile({ user: "bumba" })[0]!.startupPitch).toBeUndefined();
  });
});

describe("publishProfile and hideProfile", () => {
  test("publishes a complete builder profile; repeat succeeds", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    expect(c.publishProfile({ user: "keti" })).toEqual({});
    expect(c.publishProfile({ user: "keti" })).toEqual({});
    expect(c._getVisibleProfiles()).toEqual([{ profile: "p1", owner: "keti" }]);
  });

  test("refuses a founder without a pitch, then publishes after the pitch", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    expect(() => c.publishProfile({ user: "bumba" })).toThrow(ProfileIncomplete);
    expect(c._getProfile({ user: "bumba" })[0]!.visible).toBe(false);
    c.setStartupPitch({ user: "bumba", pitch: "Travel app" });
    c.publishProfile({ user: "bumba" });
    expect(c._getProfile({ user: "bumba" })[0]!.visible).toBe(true);
  });

  test("refuses a BOTH profile without a pitch, then publishes after the pitch", () => {
    const c = fresh();
    create(c, "bumba", "BOTH");
    expect(() => c.publishProfile({ user: "bumba" })).toThrow(ProfileIncomplete);
    c.setStartupPitch({ user: "bumba", pitch: "Travel app" });
    c.publishProfile({ user: "bumba" });
    expect(c._getProfile({ user: "bumba" })[0]!.visible).toBe(true);
  });

  test.each([
    ["blank name", { name: "  " }],
    ["blank location", { location: "" }],
    ["no skills", { skills: [] }],
    ["no interests", { interests: [] }],
  ])("refuses an incomplete profile: %s", (_label, overrides) => {
    const c = fresh();
    create(c, "keti", "BUILDER", overrides as Partial<ProfileFields>);
    expect(() => c.publishProfile({ user: "keti" })).toThrow(ProfileIncomplete);
    expect(c._getVisibleProfiles()).toEqual([]);
  });

  test("refuses publishing without a profile", () => {
    expect(() => fresh().publishProfile({ user: "nobody" })).toThrow(PublishProfileNotFound);
  });

  test("hides a visible profile and refuses hiding again", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    expect(() => c.hideProfile({ user: "keti" })).toThrow(ProfileNotVisible);
    c.publishProfile({ user: "keti" });
    expect(c.hideProfile({ user: "keti" })).toEqual({});
    expect(c._getVisibleProfiles()).toEqual([]);
    expect(() => c.hideProfile({ user: "keti" })).toThrow(ProfileNotVisible);
    expect(() => c.hideProfile({ user: "nobody" })).toThrow(ProfileNotVisible);
  });
});

describe("setRole", () => {
  test("a visible builder becomes both with a pitch, set together, and stays visible", () => {
    const concept = fresh();
    concept.createProfile({ user: "keti", role: "BUILDER", ...fields() });
    concept.publishProfile({ user: "keti" });
    expect(() => concept.setRole({ user: "keti", role: "BOTH", pitch: "   " })).toThrow(RolePitchRequired);
    expect(concept._getProfile({ user: "keti" })[0]!.role).toBe("BUILDER");
    expect(concept.setRole({ user: "keti", role: "BOTH", pitch: "Shared notes for lab groups" })).toEqual({});
    const [row] = concept._getProfile({ user: "keti" });
    expect(row!.role).toBe("BOTH");
    expect(row!.startupPitch).toBe("Shared notes for lab groups");
    expect(row!.visible).toBe(true);
  });

  test("a hidden builder may become a founder without a pitch, then needs one to publish", () => {
    const concept = fresh();
    concept.createProfile({ user: "keti", role: "BUILDER", ...fields() });
    concept.setRole({ user: "keti", role: "FOUNDER", pitch: "" });
    expect(concept._getProfile({ user: "keti" })[0]!.role).toBe("FOUNDER");
    expect(() => concept.publishProfile({ user: "keti" })).toThrow(ProfileIncomplete);
  });

  test("a founder changes freely and keeps their pitch when the supplied pitch is empty", () => {
    const concept = fresh();
    concept.createProfile({ user: "bumba", role: "FOUNDER", ...fields() });
    concept.setStartupPitch({ user: "bumba", pitch: "Travel app" });
    concept.publishProfile({ user: "bumba" });
    concept.setRole({ user: "bumba", role: "BOTH", pitch: "" });
    expect(concept._getProfile({ user: "bumba" })[0]!).toMatchObject({ role: "BOTH", startupPitch: "Travel app" });
    concept.setRole({ user: "bumba", role: "FOUNDER", pitch: "Travel app for groups" });
    expect(concept._getProfile({ user: "bumba" })[0]!).toMatchObject({ role: "FOUNDER", startupPitch: "Travel app for groups" });
  });

  test("becoming a builder hides the pitch and needed skills; choosing founder again brings them back", () => {
    const concept = fresh();
    concept.createProfile({ user: "bumba", role: "FOUNDER", ...fields() });
    concept.setStartupPitch({ user: "bumba", pitch: "Travel app" });
    concept.setNeededSkills({ user: "bumba", skills: ["design"] });
    concept.publishProfile({ user: "bumba" });
    concept.setRole({ user: "bumba", role: "BUILDER", pitch: "ignored" });
    const [builder] = concept._getProfile({ user: "bumba" });
    expect(builder!.role).toBe("BUILDER");
    expect(builder!.startupPitch).toBeUndefined();
    expect(builder!.neededSkills).toEqual([]);
    expect(builder!.visible).toBe(true);
    expect(concept._recommendationData({ user: "bumba" })[0]!.neededSkills).toEqual([]);
    // A visible builder who had a pitch needs no new one to become a founder again.
    concept.setRole({ user: "bumba", role: "FOUNDER", pitch: "" });
    expect(concept._getProfile({ user: "bumba" })[0]!).toMatchObject({
      role: "FOUNDER",
      startupPitch: "Travel app",
      neededSkills: ["design"],
      visible: true,
    });
  });

  test("choosing the current role succeeds and changes nothing", () => {
    const concept = fresh();
    concept.createProfile({ user: "keti", role: "BOTH", ...fields() });
    expect(concept.setRole({ user: "keti", role: "BOTH", pitch: "" })).toEqual({});
    expect(concept._getProfile({ user: "keti" })[0]!.role).toBe("BOTH");
  });

  test("refuses a missing profile and an unknown role, without changes", () => {
    const concept = fresh();
    expect(() => concept.setRole({ user: "nobody", role: "BOTH", pitch: "x" })).toThrow(RoleProfileNotFound);
    concept.createProfile({ user: "keti", role: "BUILDER", ...fields() });
    expect(() => concept.setRole({ user: "keti", role: "BOSS" as Role, pitch: "x" })).toThrow(InvalidRole);
    expect(concept._getProfile({ user: "keti" })[0]!.role).toBe("BUILDER");
  });

  test("compatible and incompatible candidates follow the role in both directions", () => {
    const concept = fresh();
    for (const user of ["keti", "bumba"]) {
      concept.createProfile({ user, role: "BUILDER", ...fields() });
      concept.publishProfile({ user });
    }
    expect(concept._visibleCandidates({ user: "keti" })).toEqual([]);
    expect(concept._incompatibleCandidates({ user: "keti" })).toEqual([{ candidate: "bumba" }]);
    concept.setRole({ user: "bumba", role: "BOTH", pitch: "Travel app" });
    expect(concept._visibleCandidates({ user: "keti" }).map((row) => row.candidate)).toEqual(["bumba"]);
    expect(concept._incompatibleCandidates({ user: "keti" })).toEqual([]);
    concept.setRole({ user: "bumba", role: "BUILDER", pitch: "" });
    expect(concept._visibleCandidates({ user: "keti" })).toEqual([]);
    expect(concept._incompatibleCandidates({ user: "bumba" })).toEqual([{ candidate: "keti" }]);
  });

  test("incompatible candidates include hidden profiles", () => {
    const concept = fresh();
    for (const user of ["keti", "bumba"]) concept.createProfile({ user, role: "BUILDER", ...fields() });
    // Neither is published: matching still needs to know that two builders never meet.
    expect(concept._incompatibleCandidates({ user: "keti" })).toEqual([{ candidate: "bumba" }]);
    expect(concept._incompatibleCandidates({ user: "nobody" })).toEqual([]);
  });
});

describe("setNeededSkills", () => {
  test("a founder lists needed skills, which reads and candidate rows carry", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    create(c, "bumba", "FOUNDER");
    c.setStartupPitch({ user: "bumba", pitch: "Pitch" });
    expect(c.setNeededSkills({ user: "bumba", skills: ["iOS development", "machine learning"] })).toEqual({});
    c.publishProfile({ user: "bumba" });
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toEqual(["iOS development", "machine learning"]);
    expect(c._recommendationData({ user: "bumba" })[0]!.neededSkills).toEqual([
      "iOS development",
      "machine learning",
    ]);
    expect(c._visibleCandidates({ user: "keti" })[0]!.neededSkills).toEqual([
      "iOS development",
      "machine learning",
    ]);
  });

  test("replacing and clearing needed skills; a visible founder stays visible", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    c.setStartupPitch({ user: "bumba", pitch: "Pitch" });
    c.publishProfile({ user: "bumba" });
    c.setNeededSkills({ user: "bumba", skills: ["sales"] });
    c.setNeededSkills({ user: "bumba", skills: [] });
    const [row] = c._getProfile({ user: "bumba" });
    expect(row!.neededSkills).toEqual([]);
    expect(row!.visible).toBe(true);
  });

  test("a BOTH profile can list needed skills; becoming both keeps them", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    c.setNeededSkills({ user: "bumba", skills: ["design"] });
    c.setRole({ user: "bumba", role: "BOTH", pitch: "" });
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toEqual(["design"]);
    c.setNeededSkills({ user: "bumba", skills: ["design", "sales"] });
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toEqual(["design", "sales"]);
  });

  test("updating the profile keeps needed skills", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    c.setNeededSkills({ user: "bumba", skills: ["design"] });
    c.updateProfile({ user: "bumba", ...fields({ name: "Bumba B" }) });
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toEqual(["design"]);
  });

  test("refuses missing profiles, builders, blank entries, and more than 8, without changes", () => {
    const c = fresh();
    expect(() => c.setNeededSkills({ user: "nobody", skills: [] })).toThrow(NeedsProfileNotFound);
    create(c, "keti", "BUILDER");
    expect(() => c.setNeededSkills({ user: "keti", skills: ["sales"] })).toThrow(NeedsNotFounder);
    expect(c._getProfile({ user: "keti" })[0]!.neededSkills).toEqual([]);
    create(c, "bumba", "FOUNDER");
    c.setNeededSkills({ user: "bumba", skills: ["design"] });
    expect(() => c.setNeededSkills({ user: "bumba", skills: ["sales", "  "] })).toThrow(InvalidNeededSkills);
    const nine = Array.from({ length: 9 }, (_, i) => `skill ${i}`);
    expect(() => c.setNeededSkills({ user: "bumba", skills: nine })).toThrow(InvalidNeededSkills);
    expect(c.setNeededSkills({ user: "bumba", skills: nine.slice(0, 8) })).toEqual({});
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toHaveLength(8);
  });

  test("profiles saved before needed skills existed load with none", () => {
    const c = new ProfileSettingConcept({
      initial: [
        {
          profile: "p1",
          owner: "bumba",
          role: "FOUNDER",
          ...fields(),
          startupPitch: "Pitch",
          visible: true,
        },
      ],
    });
    expect(c._getProfile({ user: "bumba" })[0]!.neededSkills).toEqual([]);
  });
});

describe("profile size limits", () => {
  test("at most 15 skills and 10 interests", () => {
    const c = fresh();
    const many = (n: number) => Array.from({ length: n }, (_, i) => `entry ${i}`);
    expect(() => create(c, "keti", "BUILDER", { skills: many(16) })).toThrow(InvalidProfile);
    expect(() => create(c, "keti", "BUILDER", { interests: many(11) })).toThrow(InvalidProfile);
    create(c, "keti", "BUILDER", { skills: many(15), interests: many(10) });
    expect(() => c.updateProfile({ user: "keti", ...fields({ skills: many(16) }) })).toThrow(
      InvalidProfileUpdate,
    );
  });
});

describe("updateProfile", () => {
  test("replaces editable fields and keeps role, pitch, and visibility", () => {
    const c = fresh();
    create(c, "bumba", "FOUNDER");
    c.setStartupPitch({ user: "bumba", pitch: "Pitch" });
    c.publishProfile({ user: "bumba" });
    const next = fields({ name: "Bumba B", skills: ["sales", "design"], availability: 20 });
    expect(c.updateProfile({ user: "bumba", ...next })).toEqual({});
    expect(c._getProfile({ user: "bumba" })).toEqual([
      {
        profile: "p1",
        role: "FOUNDER",
        ...next,
        displayName: "Bumba B.",
        startupPitch: "Pitch",
        neededSkills: [],
        visible: true,
      },
    ]);
  });

  test("refuses a missing profile and invalid data without changes", () => {
    const c = fresh();
    expect(() => c.updateProfile({ user: "nobody", ...fields() })).toThrow(UpdateProfileNotFound);
    create(c, "keti", "BUILDER");
    const before = c._getProfile({ user: "keti" });
    expect(() => c.updateProfile({ user: "keti", ...fields({ latitude: 100 }) })).toThrow(
      InvalidProfileUpdate,
    );
    expect(c._getProfile({ user: "keti" })).toEqual(before);
  });

  test("refuses making a visible profile incomplete, allows it while hidden", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    c.publishProfile({ user: "keti" });
    const before = c._getProfile({ user: "keti" });
    expect(() => c.updateProfile({ user: "keti", ...fields({ skills: [] }) })).toThrow(
      UpdateWouldUnpublish,
    );
    expect(c._getProfile({ user: "keti" })).toEqual(before);
    c.hideProfile({ user: "keti" });
    expect(c.updateProfile({ user: "keti", ...fields({ skills: [] }) })).toEqual({});
    expect(c._getProfile({ user: "keti" })[0]!.skills).toEqual([]);
  });
});

describe("reads", () => {
  test("_getProfile answers no row for an unknown user", () => {
    expect(fresh()._getProfile({ user: "nobody" })).toEqual([]);
  });

  test("_recommendationData returns role, visibility, and data", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    expect(c._recommendationData({ user: "keti" })).toEqual([
      {
        role: "BUILDER",
        visible: false,
        skills: ["software engineering"],
        neededSkills: [],
        interests: ["data tools"],
        university: "MIT",
        latitude: 42.36,
        longitude: -71.09,
        availability: 10,
      },
    ]);
    expect(c._recommendationData({ user: "nobody" })).toEqual([]);
  });

  test("_visibleCandidates returns visible compatible profiles in creation order", () => {
    const c = fresh();
    create(c, "keti", "BUILDER");
    create(c, "bumba", "FOUNDER");
    create(c, "ana", "BUILDER");
    create(c, "dato", "FOUNDER");
    create(c, "eka", "FOUNDER");
    c.setStartupPitch({ user: "bumba", pitch: "x" });
    c.setStartupPitch({ user: "dato", pitch: "y" });
    c.publishProfile({ user: "dato" });
    c.publishProfile({ user: "bumba" });
    c.publishProfile({ user: "ana" });
    expect(c._visibleCandidates({ user: "keti" }).map((row) => row.candidate)).toEqual([
      "bumba",
      "dato",
    ]);
    expect(c._visibleCandidates({ user: "bumba" }).map((row) => row.candidate)).toEqual(["ana", "dato"]);
    expect(c._visibleCandidates({ user: "nobody" })).toEqual([]);
    expect(c._visibleCandidates({ user: "keti" })[0]).toEqual({
      candidate: "bumba",
      skills: ["software engineering"],
      neededSkills: [],
      interests: ["data tools"],
      university: "MIT",
      latitude: 42.36,
      longitude: -71.09,
      availability: 10,
    });
  });
});

describe("_visibleCandidates with BOTH", () => {
  /** Publishes a profile with the given role, setting a pitch when one is needed. */
  function publish(c: ProfileSettingConcept, user: string, role: Role) {
    create(c, user, role);
    if (role !== "BUILDER") c.setStartupPitch({ user, pitch: "Pitch" });
    c.publishProfile({ user });
  }

  test("pairs BOTH with every role, never itself, and keeps two builders apart", () => {
    const c = fresh();
    publish(c, "keti", "BUILDER");
    publish(c, "bumba", "FOUNDER");
    publish(c, "ana", "BOTH");
    publish(c, "dato", "BOTH");
    publish(c, "eka", "BUILDER");
    const candidates = (user: string) =>
      c._visibleCandidates({ user }).map((row) => row.candidate);
    expect(candidates("ana")).toEqual(["keti", "bumba", "dato", "eka"]);
    expect(candidates("keti")).toEqual(["bumba", "ana", "dato"]);
    expect(candidates("bumba")).toEqual(["keti", "ana", "dato", "eka"]);
  });

  test("pairs founders with other founders, but never two builders", () => {
    const c = fresh();
    publish(c, "keti", "FOUNDER");
    publish(c, "bumba", "FOUNDER");
    publish(c, "ana", "BUILDER");
    publish(c, "eka", "BUILDER");
    const candidates = (user: string) =>
      c._visibleCandidates({ user }).map((row) => row.candidate);
    expect(candidates("keti")).toEqual(["bumba", "ana", "eka"]);
    expect(candidates("bumba")).toEqual(["keti", "ana", "eka"]);
    expect(candidates("ana")).toEqual(["keti", "bumba"]);
  });
});
