import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { no, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { Portraying } = concepts;

/** Sets the session user's portrait. */
const Set = endpoint(
  "/avatars/set",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "emoji", "color"]);
    return receive({ session: v.session, emoji: v.emoji, color: v.color })
      .then(sessionUser(v))
      .then(Portraying.setPortrait({ user: v.user, emoji: v.emoji, color: v.color }).responds({}))
      .then(respond({ saved: true }));
  },
  { input: { required: ["emoji", "color"], defaults: { session: "" } } },
);

/** Reads any account's portrait; an account without one answers NO_PORTRAIT. */
const Get = endpoint(
  "/avatars/get",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other", "emoji", "color"]);
    return receive({ session: v.session, user: v.other })
      .then(sessionUser(v))
      .then(
        where(Portraying._getPortrait({ user: v.other }).is({ emoji: v.emoji, color: v.color }))
          .then(respond({ emoji: v.emoji, color: v.color }))
          .named("has-portrait"),
        where(no(Portraying._getPortrait({ user: v.other })))
          .then(respond({ error: "NO_PORTRAIT" }))
          .named("no-portrait"),
      );
  },
  { input: { required: ["user"], defaults: { session: "" } } },
);

export const composition = {
  Requests: { Set },
  Reads: { Get },
};
