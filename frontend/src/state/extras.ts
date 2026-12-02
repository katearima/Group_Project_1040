import { reactive, watch } from "vue";
import { api } from "../api/client.ts";
import type { Commitment, Stage, StartTime } from "../../../src/concepts/prompts.ts";
import { call, type Result, useSession } from "./session.ts";

/** What `/about/view` and `/about/mine` answer. */
export interface Introduction {
  pronouns: string;
  languages: string[];
  linkedin: string;
  github: string;
  website: string;
  prompts: { prompt: string; answer: string }[];
  commitment: Commitment;
  start: StartTime;
  stage: Stage;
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
  commitment: "NONE",
  start: "NONE",
  stage: "NONE",
};

const intros = reactive(new Map<string, Result<Introduction | null>>());
const galleries = reactive(new Map<string, Result<GalleryPhoto[]>>());
const pendingIntros = new Set<string>();
const pendingGalleries = new Set<string>();

const { state } = useSession();
watch(
  () => state.session,
  () => {
    intros.clear();
    galleries.clear();
    pendingIntros.clear();
    pendingGalleries.clear();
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

export function introductionOf(user: string) {
  return intros.get(user);
}

export function galleryOf(user: string) {
  return galleries.get(user);
}

/** Saves the signed-in person's introduction and updates every view of it. */
export async function saveIntroduction(user: string, intro: Introduction) {
  const session = state.session;
  const result = await call("/about/set", (session) => api.about.set({ session, ...intro }));
  if (result.ok && session === state.session) intros.set(user, { ok: true, data: copyIntroduction(intro) });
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
