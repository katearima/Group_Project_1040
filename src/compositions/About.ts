import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { no, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { Introducing, ProfileSetting } = concepts;

const FIELDS = ["pronouns", "languages", "linkedin", "github", "website", "prompts", "commitment", "start", "stage"] as const;

/** Picks the introduction fields out of a binding bag. */
const fieldsOf = (v: Record<string, any>) => Object.fromEntries(FIELDS.map((field) => [field, v[field]]));

/** Replaces the session user's introduction. Display only: nothing is refreshed. */
const Set = endpoint(
  "/about/set",
  (bag) => {
    const v = take(bag, ["session", "user", "time", ...FIELDS]);
    return receive({ session: v.session, ...fieldsOf(v) })
      .then(sessionUser(v))
      .then(Introducing.setIntroduction({ user: v.user, ...fieldsOf(v) } as any).responds({}))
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
        commitment: "NONE",
        start: "NONE",
        stage: "NONE",
      },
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

/** Another person's introduction, only while their profile is visible (like /profiles/view). */
const View = endpoint(
  "/about/view",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other", ...FIELDS]);
    return receive({ session: v.session, other: v.other })
      .then(sessionUser(v))
      .then(
        where(
          ProfileSetting._getProfile({ user: v.other }).is({ visible: true }),
          Introducing._getIntroduction({ user: v.other }).is(fieldsOf(v) as any),
        )
          .then(respond(fieldsOf(v)))
          .named("visible-with-introduction"),
        where(
          ProfileSetting._getProfile({ user: v.other }).is({ visible: true }),
          no(Introducing._getIntroduction({ user: v.other })),
        )
          .then(respond({ error: "NO_INTRODUCTION" }))
          .named("visible-without-introduction"),
        where(ProfileSetting._getProfile({ user: v.other }).is({ visible: false }))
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
  Requests: { Set },
  Reads: { Mine, View },
};
