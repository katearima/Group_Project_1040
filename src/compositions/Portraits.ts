import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { no, whether, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { Picturing, Portraying } = concepts;

/** Sets the session user's portrait. */
const Set = endpoint(
  "/avatars/set",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "figure", "color"]);
    return receive({ session: v.session, figure: v.figure, color: v.color })
      .then(sessionUser(v))
      .then(Portraying.setPortrait({ user: v.user, figure: v.figure, color: v.color }).responds({}))
      .then(respond({ saved: true }));
  },
  { input: { required: ["figure", "color"], defaults: { session: "" } } },
);

/**
 * Reads how any account is pictured: their chosen figure and, when they uploaded one, their profile
 * photo (Picturing), in one request so every avatar costs one read. Neither answers NO_PORTRAIT.
 */
const Get = endpoint(
  "/avatars/get",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other", "figure", "color", "image"]);
    return receive({ session: v.session, user: v.other })
      .then(sessionUser(v))
      .then(
        where(
          Portraying._getPortrait({ user: v.other }).is({ figure: v.figure, color: v.color }),
          whether(Picturing._getProfilePhoto({ user: v.other }).is({ image: v.image })),
        )
          .then(respond({ figure: v.figure, color: v.color, image: v.image }))
          .named("has-portrait"),
        where(no(Portraying._getPortrait({ user: v.other })), Picturing._getProfilePhoto({ user: v.other }).is({ image: v.image }))
          .then(respond({ image: v.image }))
          .named("photo-only"),
        where(no(Portraying._getPortrait({ user: v.other })), no(Picturing._getProfilePhoto({ user: v.other })))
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
