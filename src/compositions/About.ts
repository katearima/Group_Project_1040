import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { is, no, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { Introducing, MutualMatching, ProfileSetting } = concepts;

/** The introduction proper, written by /about/set. */
const INTRO_FIELDS = [
  "pronouns",
  "languages",
  "linkedin",
  "github",
  "website",
  "prompts",
  "favorites",
  "commitment",
  "start",
  "stage",
  "workMode",
  "compensation",
] as const;
/** A founder's pitch details, written by /about/set-pitch. */
const PITCH_FIELDS = ["problem", "solution", "traction", "teamSize", "rolesOpen", "deckLink"] as const;
/** Everything the reads answer. */
const FIELDS = [...INTRO_FIELDS, ...PITCH_FIELDS] as const;

const pick = (names: readonly string[]) => (v: Record<string, any>) =>
  Object.fromEntries(names.map((field) => [field, v[field]]));
/** Picks the fields out of a binding bag. */
const fieldsOf = pick(FIELDS);
const introOf = pick(INTRO_FIELDS);
const pitchOf = pick(PITCH_FIELDS);

/** Replaces the session user's introduction. Display only: nothing is refreshed. */
const Set = endpoint(
  "/about/set",
  (bag) => {
    const v = take(bag, ["session", "user", "time", ...INTRO_FIELDS]);
    return receive({ session: v.session, ...introOf(v) })
      .then(sessionUser(v))
      .then(Introducing.setIntroduction({ user: v.user, ...introOf(v) } as any).responds({}))
      .then(respond({ saved: true }));
  },
  {
    input: {
      defaults: {
        session: "",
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
    },
  },
);

/** Replaces a founder's pitch details. Display only: nothing is refreshed. */
const SetPitch = endpoint(
  "/about/set-pitch",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "role", ...PITCH_FIELDS]);
    const profileRole = ProfileSetting._getProfile({ user: v.user }).is({ role: v.role });
    return receive({ session: v.session, ...pitchOf(v) })
      .then(sessionUser(v))
      .then(
        where(profileRole, is.among(v.role, ["FOUNDER", "BOTH"]))
          .then(Introducing.setPitchDetails({ user: v.user, ...pitchOf(v) } as any).responds({}))
          .then(respond({ saved: true }))
          .named("founder"),
        where(ProfileSetting._getProfile({ user: v.user }).is({ role: "BUILDER" }))
          .then(respond({ error: "PITCH_DETAILS_NOT_FOUNDER" }))
          .named("builder"),
        where(no(ProfileSetting._getProfile({ user: v.user })))
          .then(respond({ error: "NO_PROFILE" }))
          .named("no-profile"),
      );
  },
  {
    input: {
      defaults: { session: "", problem: "", solution: "", traction: "", teamSize: 0, rolesOpen: [], deckLink: "" },
    },
  },
);

/** The session user's own introduction. */
const Mine = endpoint(
  "/about/mine",
  (bag) => {
    const v = take(bag, ["session", "user", "time", ...FIELDS]);
    return receive({ session: v.session })
      .then(sessionUser(v))
      .then(
        where(Introducing._getIntroduction({ user: v.user }).is(fieldsOf(v) as any))
          .then(respond(fieldsOf(v)))
          .named("has-introduction"),
        where(no(Introducing._getIntroduction({ user: v.user })))
          .then(respond({ error: "NO_INTRODUCTION" }))
          .named("no-introduction"),
      );
  },
  { input: { defaults: { session: "" } } },
);

/** Another person's introduction, while their profile is visible or they are an active match. */
const View = endpoint(
  "/about/view",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other", ...FIELDS]);
    const [visWith, visWithout, matchWith, matchWithout] = [
      { name: "visible", guard: [ProfileSetting._getProfile({ user: v.other }).is({ visible: true })] as const },
      {
        name: "matched-hidden",
        guard: [
          ProfileSetting._getProfile({ user: v.other }).is({ visible: false }),
          MutualMatching._getMatches({ user: v.user }).is({ other: v.other }),
        ] as const,
      },
    ].flatMap(({ name, guard }) => [
      where(...guard, Introducing._getIntroduction({ user: v.other }).is(fieldsOf(v) as any))
        .then(respond(fieldsOf(v)))
        .named(`${name}-with-introduction`),
      where(...guard, no(Introducing._getIntroduction({ user: v.other })))
        .then(respond({ error: "NO_INTRODUCTION" }))
        .named(`${name}-without-introduction`),
    ]);
    return receive({ session: v.session, other: v.other })
      .then(sessionUser(v))
      .then(
        visWith,
        visWithout,
        matchWith,
        matchWithout,
        where(
          ProfileSetting._getProfile({ user: v.other }).is({ visible: false }),
          no(MutualMatching._getMatches({ user: v.user }).is({ other: v.other })),
        )
          .then(respond({ error: "NO_PROFILE" }))
          .named("hidden-profile"),
        where(no(ProfileSetting._getProfile({ user: v.other })))
          .then(respond({ error: "NO_PROFILE" }))
          .named("no-profile"),
      );
  },
  { input: { required: ["other"], defaults: { session: "" } } },
);

export const composition = {
  Requests: { Set, SetPitch },
  Reads: { Mine, View },
};
