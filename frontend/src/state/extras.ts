import { reactive, watch } from "vue";
import { api } from "../api/client.ts";
import type { Commitment, Compensation, Stage, StartTime, WorkMode } from "../../../src/concepts/prompts.ts";
import { call, type Result, useSession } from "./session.ts";

/** What anyone saves with `/about/set`. */
export interface AboutFields {
  pronouns: string;
  languages: string[];
  linkedin: string;
  github: string;
  website: string;
  prompts: { prompt: string; answer: string }[];
  /** Up to three favorite things, in the order chosen. Display only. */
  favorites: { favorite: string; answer: string }[];
  commitment: Commitment;
  start: StartTime;
  stage: Stage;
  workMode: WorkMode;
  compensation: Compensation;
}

/** What a founder saves with `/about/set-pitch`. */
export interface PitchDetails {
  problem: string;
  solution: string;
  traction: string;
  teamSize: number;
  rolesOpen: string[];
  deckLink: string;
}

/** What `/about/view` and `/about/mine` answer: both together. */
export type Introduction = AboutFields & PitchDetails;

export interface PitchSlide {
  slide: string;
  image: string;
  caption: string;
}

export interface GalleryPhoto {
  photo: string;
  image: string;
  caption: string;
}

/** A plain deep copy. (structuredClone refuses Vue's reactive proxies; introductions are plain JSON.) */
export function copyIntroduction(intro: Introduction): Introduction {
  return JSON.parse(JSON.stringify(intro)) as Introduction;
}

export const EMPTY_INTRODUCTION: Introduction = {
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
  problem: "",
  solution: "",
  traction: "",
  teamSize: 0,
  rolesOpen: [],
  deckLink: "",
};

const ABOUT_KEYS = [
  "pronouns", "languages", "linkedin", "github", "website", "prompts", "favorites", "commitment", "start", "stage", "workMode", "compensation",
] as const satisfies readonly (keyof AboutFields)[];
const PITCH_KEYS = ["problem", "solution", "traction", "teamSize", "rolesOpen", "deckLink"] as const satisfies readonly (keyof PitchDetails)[];

function pick<T extends object, K extends keyof T>(from: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((key) => [key, from[key]])) as Pick<T, K>;
}

/** The about-you fields of an introduction. */
export const aboutFieldsOf = (intro: Introduction): AboutFields => pick(intro, ABOUT_KEYS);
/** The pitch details of an introduction. */
export const pitchDetailsOf = (intro: Introduction): PitchDetails => pick(intro, PITCH_KEYS);

const intros = reactive(new Map<string, Result<Introduction | null>>());
const galleries = reactive(new Map<string, Result<GalleryPhoto[]>>());
const slideshows = reactive(new Map<string, Result<PitchSlide[]>>());
const pendingIntros = new Set<string>();
const pendingGalleries = new Set<string>();
const pendingSlides = new Set<string>();

const { state } = useSession();
watch(
  () => state.session,
  () => {
    intros.clear();
    galleries.clear();
    slideshows.clear();
    pendingIntros.clear();
    pendingGalleries.clear();
    pendingSlides.clear();
  },
  { flush: "sync" },
);

async function load<T>(
  user: string,
  cache: Map<string, Result<T>>,
  pending: Set<string>,
  read: () => Promise<Result<T>>,
  retry: boolean,
) {
  const session = state.session;
  if (!user || !session || pending.has(user) || (!retry && cache.has(user))) return;
  pending.add(user);
  cache.delete(user);
  const result = await read();
  if (session !== state.session) return;
  pending.delete(user);
  cache.set(user, result);
}

/** The owner can load their introduction while their profile is a draft. */
export function loadIntroduction(user: string, retry = false) {
  return load(user, intros, pendingIntros, async () => {
    const result = user === state.username
      ? await call<Introduction>("/about/mine", (session) => api.about.mine({ session }))
      : await call<Introduction>("/about/view", (session) => api.about.view({ session, other: user }));
    if (!result.ok && result.error === "NOT_FOUND") return { ok: true, data: null };
    return result;
  }, retry);
}

/** Gallery images are fetched separately when the gallery is about to be shown. */
export function loadGallery(user: string, retry = false) {
  return load(user, galleries, pendingGalleries, async () => {
    const result = user === state.username
      ? await call<{ photos: GalleryPhoto[] }>("/photos/my-gallery", (session) => api.photos["my-gallery"]({ session }))
      : await call<{ photos: GalleryPhoto[] }>("/photos/gallery", (session) => api.photos.gallery({ session, other: user }));
    if (result.ok) return { ok: true, data: result.data.photos };
    return result.error === "NOT_FOUND" ? { ok: true, data: [] } : result;
  }, retry);
}

/** A founder's pitch slides, shown at the top of their pitch. */
export function loadSlides(user: string, retry = false) {
  return load(user, slideshows, pendingSlides, async () => {
    const result = user === state.username
      ? await call<{ slides: PitchSlide[] }>("/photos/my-slides", (session) => api.photos["my-slides"]({ session }))
      : await call<{ slides: PitchSlide[] }>("/photos/slides", (session) => api.photos.slides({ session, other: user }));
    if (result.ok) return { ok: true, data: result.data.slides };
    return result.error === "NOT_FOUND" ? { ok: true, data: [] } : result;
  }, retry);
}

export function slidesOf(user: string) {
  return slideshows.get(user);
}

export function introductionOf(user: string) {
  return intros.get(user);
}

export function galleryOf(user: string) {
  return galleries.get(user);
}

/** Puts saved fields into the cached introduction, keeping the rest of it. */
function remember(user: string, fields: Partial<Introduction>) {
  const known = intros.get(user);
  const base = known?.ok && known.data ? known.data : EMPTY_INTRODUCTION;
  intros.set(user, { ok: true, data: copyIntroduction({ ...base, ...fields }) });
}

/** Saves the signed-in person's about-you fields and updates every view of them. Pitch details are kept. */
export async function saveIntroduction(user: string, about: AboutFields) {
  const session = state.session;
  const fields = aboutFieldsOf(about as Introduction);
  const result = await call("/about/set", (session) => api.about.set({ session, ...fields }));
  if (result.ok && session === state.session) remember(user, fields);
  return result;
}

/** Saves a founder's pitch details and updates every view of them. The about-you fields are kept. */
export async function savePitchDetails(user: string, pitch: PitchDetails) {
  const session = state.session;
  const fields = pitchDetailsOf(pitch as Introduction);
  const result = await call("/about/set-pitch", (session) => api.about["set-pitch"]({ session, ...fields }));
  if (result.ok && session === state.session) remember(user, fields);
  return result;
}

export async function addGalleryPhoto(user: string, image: string, caption: string) {
  const session = state.session;
  const result = await call<{ photo: string }>("/photos/add", (session) => api.photos.add({ session, image, caption }));
  const gallery = galleryOf(user);
  if (result.ok && session === state.session && gallery?.ok) {
    const photo = { photo: result.data.photo, image, caption: caption.trim() };
    galleries.set(user, { ok: true, data: [...gallery.data, photo] });
  }
  return result;
}

export async function removeGalleryPhoto(user: string, photo: string) {
  const session = state.session;
  const result = await call("/photos/remove", (session) => api.photos.remove({ session, photo }));
  const gallery = galleryOf(user);
  if (session === state.session && gallery?.ok && (result.ok || result.error === "NOT_FOUND")) {
    galleries.set(user, { ok: true, data: gallery.data.filter((each) => each.photo !== photo) });
  }
  return result;
}

export async function addPitchSlide(user: string, image: string, caption: string) {
  const session = state.session;
  const result = await call<{ slide: string }>("/photos/add-slide", (session) => api.photos["add-slide"]({ session, image, caption }));
  const slides = slidesOf(user);
  if (result.ok && session === state.session && slides?.ok) {
    slideshows.set(user, { ok: true, data: [...slides.data, { slide: result.data.slide, image, caption: caption.trim() }] });
  }
  return result;
}

export async function removePitchSlide(user: string, slide: string) {
  const session = state.session;
  const result = await call("/photos/remove-slide", (session) => api.photos["remove-slide"]({ session, slide }));
  const slides = slidesOf(user);
  if (session === state.session && slides?.ok && (result.ok || result.error === "NOT_FOUND")) {
    slideshows.set(user, { ok: true, data: slides.data.filter((each) => each.slide !== slide) });
  }
  return result;
}
