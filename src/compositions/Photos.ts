import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { each, former, no, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { Picturing, ProfileSetting } = concepts;

const GalleryRows = former("the gallery photos of (user)", ({ user }, { photo, image, caption }) =>
  each(Picturing._getGallery({ user }).is({ photo, image, caption })).form({ photo, image, caption }),
);

/** Sets the session user's profile photo, replacing any earlier one. */
const SetProfile = endpoint(
  "/photos/set-profile",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "image"]);
    return receive({ session: v.session, image: v.image })
      .then(sessionUser(v))
      .then(Picturing.setProfilePhoto({ user: v.user, image: v.image, uploadedAt: v.time }).responds({}))
      .then(respond({ saved: true }));
  },
  { input: { required: ["image"], defaults: { session: "" } } },
);

/** Removes the session user's profile photo, bringing their figure back. */
const RemoveProfile = endpoint(
  "/photos/remove-profile",
  (bag) => {
    const v = take(bag, ["session", "user", "time"]);
    return receive({ session: v.session })
      .then(sessionUser(v))
      .then(Picturing.removeProfilePhoto({ user: v.user }).responds({}))
      .then(respond({ removed: true }));
  },
  { input: { defaults: { session: "" } } },
);

/** Reads any account's profile photo; an account without one answers NO_PHOTO. */
const Profile = endpoint(
  "/photos/profile",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other", "image"]);
    return receive({ session: v.session, user: v.other })
      .then(sessionUser(v))
      .then(
        where(Picturing._getProfilePhoto({ user: v.other }).is({ image: v.image }))
          .then(respond({ image: v.image }))
          .named("has-photo"),
        where(no(Picturing._getProfilePhoto({ user: v.other })))
          .then(respond({ error: "NO_PHOTO" }))
          .named("no-photo"),
      );
  },
  { input: { required: ["user"], defaults: { session: "" } } },
);

/** Adds a photo to the session user's gallery. */
const Add = endpoint(
  "/photos/add",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "image", "caption", "photo"]);
    return receive({ session: v.session, image: v.image, caption: v.caption })
      .then(sessionUser(v))
      .then(
        Picturing.addGalleryPhoto({ user: v.user, image: v.image, caption: v.caption, uploadedAt: v.time }).responds({
          photo: v.photo,
        }),
      )
      .then(respond({ photo: v.photo }));
  },
  { input: { required: ["image"], defaults: { session: "", caption: "" } } },
);

/** Removes one of the session user's gallery photos. */
const Remove = endpoint(
  "/photos/remove",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "photo"]);
    return receive({ session: v.session, photo: v.photo })
      .then(sessionUser(v))
      .then(Picturing.removeGalleryPhoto({ user: v.user, photo: v.photo }).responds({}))
      .then(respond({ removed: true }));
  },
  { input: { required: ["photo"], defaults: { session: "" } } },
);

/** The session user's own gallery, with or without a profile. */
const MyGallery = endpoint(
  "/photos/my-gallery",
  (bag) => {
    const v = take(bag, ["session", "user", "time"]);
    return receive({ session: v.session })
      .then(sessionUser(v))
      .then(respond({ photos: GalleryRows({ user: v.user }) }));
  },
  { input: { defaults: { session: "" } } },
);

/** Another person's gallery, only while their profile is visible (like /profiles/view). */
const Gallery = endpoint(
  "/photos/gallery",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other"]);
    return receive({ session: v.session, other: v.other })
      .then(sessionUser(v))
      .then(
        where(ProfileSetting._getProfile({ user: v.other }).is({ visible: true }))
          .then(respond({ photos: GalleryRows({ user: v.other }) }))
          .named("visible-profile"),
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
  Requests: { SetProfile, RemoveProfile, Add, Remove },
  Reads: { Profile, MyGallery, Gallery },
};
