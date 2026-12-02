import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { each, former, is, no, where } from "@mit-sdg/sync-engine/language";
import { concepts } from "../concepts.ts";
import { sessionUser, take } from "./Profiles.ts";

const { MutualMatching, Picturing, ProfileSetting } = concepts;

/** Branches for reading another person's photos/slides: visible profile or active match. */
function viewableBranches(user: any, other: any, payload: Record<string, unknown>) {
  return [
    where(ProfileSetting._getProfile({ user: other }).is({ visible: true }))
      .then(respond(payload))
      .named("visible-profile"),
    where(
      ProfileSetting._getProfile({ user: other }).is({ visible: false }),
      MutualMatching._getMatches({ user }).is({ other }),
    )
      .then(respond(payload))
      .named("matched-hidden-profile"),
    where(
      ProfileSetting._getProfile({ user: other }).is({ visible: false }),
      no(MutualMatching._getMatches({ user }).is({ other })),
    )
      .then(respond({ error: "NO_PROFILE" }))
      .named("hidden-profile"),
    where(no(ProfileSetting._getProfile({ user: other })))
      .then(respond({ error: "NO_PROFILE" }))
      .named("no-profile"),
  ] as const;
}

const GalleryRows = former("the gallery photos of (user)", ({ user }, { photo, image, caption }) =>
  each(Picturing._getGallery({ user }).is({ photo, image, caption })).form({ photo, image, caption }),
);

const SlideRows = former("the pitch slides of (user)", ({ user }, { slide, image, caption }) =>
  each(Picturing._getPitchSlides({ user }).is({ slide, image, caption })).form({ slide, image, caption }),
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

/** Another person's gallery, while their profile is visible or they are an active match. */
const Gallery = endpoint(
  "/photos/gallery",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other"]);
    const [visible, matchedHidden, hidden, missing] = viewableBranches(v.user, v.other, {
      photos: GalleryRows({ user: v.other }),
    });
    return receive({ session: v.session, other: v.other })
      .then(sessionUser(v))
      .then(visible, matchedHidden, hidden, missing);
  },
  { input: { required: ["other"], defaults: { session: "" } } },
);

/** Adds a pitch slide for a founder (FOUNDER or BOTH). */
const AddSlide = endpoint(
  "/photos/add-slide",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "role", "image", "caption", "slide"]);
    return receive({ session: v.session, image: v.image, caption: v.caption })
      .then(sessionUser(v))
      .then(
        where(ProfileSetting._getProfile({ user: v.user }).is({ role: v.role }), is.among(v.role, ["FOUNDER", "BOTH"]))
          .then(
            Picturing.addPitchSlide({ user: v.user, image: v.image, caption: v.caption, uploadedAt: v.time }).responds({
              slide: v.slide,
            }),
          )
          .then(respond({ slide: v.slide }))
          .named("founder"),
        where(ProfileSetting._getProfile({ user: v.user }).is({ role: "BUILDER" }))
          .then(respond({ error: "SLIDES_NOT_FOUNDER" }))
          .named("builder"),
        where(no(ProfileSetting._getProfile({ user: v.user })))
          .then(respond({ error: "NO_PROFILE" }))
          .named("no-profile"),
      );
  },
  { input: { required: ["image"], defaults: { session: "", caption: "" } } },
);

/** Removes one of the session user's pitch slides, whatever their role. */
const RemoveSlide = endpoint(
  "/photos/remove-slide",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "slide"]);
    return receive({ session: v.session, slide: v.slide })
      .then(sessionUser(v))
      .then(Picturing.removePitchSlide({ user: v.user, slide: v.slide }).responds({}))
      .then(respond({ removed: true }));
  },
  { input: { required: ["slide"], defaults: { session: "" } } },
);

/** The session user's own pitch slides. */
const MySlides = endpoint(
  "/photos/my-slides",
  (bag) => {
    const v = take(bag, ["session", "user", "time"]);
    return receive({ session: v.session })
      .then(sessionUser(v))
      .then(respond({ slides: SlideRows({ user: v.user }) }));
  },
  { input: { defaults: { session: "" } } },
);

/** Another person's pitch slides, while their profile is visible or they are an active match. */
const Slides = endpoint(
  "/photos/slides",
  (bag) => {
    const v = take(bag, ["session", "user", "time", "other"]);
    const [visible, matchedHidden, hidden, missing] = viewableBranches(v.user, v.other, {
      slides: SlideRows({ user: v.other }),
    });
    return receive({ session: v.session, other: v.other })
      .then(sessionUser(v))
      .then(visible, matchedHidden, hidden, missing);
  },
  { input: { required: ["other"], defaults: { session: "" } } },
);

export const composition = {
  Requests: { SetProfile, RemoveProfile, Add, Remove, AddSlide, RemoveSlide },
  Reads: { Profile, MyGallery, Gallery, MySlides, Slides },
};
