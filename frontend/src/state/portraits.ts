import { reactive } from "vue";
import { api } from "../api/client.ts";
import { call } from "./session.ts";

export interface PortraitChoice {
  figure: string;
  color: string;
}

/** How someone is pictured: their chosen figure (if any) and their uploaded profile photo (if any). */
export interface Look {
  figure: string | null;
  color: string | null;
  image: string | null;
}

/**
 * Looks by username, fetched once per page load from `/avatars/get` (figure and photo in one read) and
 * shared by every avatar. `null` means the person has neither (or it could not be read), so their default
 * figure shows; a missing key means not asked yet.
 */
const known = reactive(new Map<string, Look | null>());
const pending = new Set<string>();

async function fetchLook(username: string) {
  pending.add(username);
  const result = await call<Partial<Look>>("/avatars/get", (session) => api.avatars.get({ session, user: username }));
  pending.delete(username);
  known.set(
    username,
    result.ok ? { figure: result.data.figure ?? null, color: result.data.color ?? null, image: result.data.image ?? null } : null,
  );
}

function lookOf(username: string): Look | null {
  if (!known.has(username) && !pending.has(username)) void fetchLook(username);
  return known.get(username) ?? null;
}

/** The person's chosen figure, or null for their default figure. Asks the server the first time. */
export function portraitOf(username: string): PortraitChoice | null {
  const look = lookOf(username);
  return look?.figure && look.color ? { figure: look.figure, color: look.color } : null;
}

/** The person's uploaded profile photo, or null. */
export function photoOf(username: string): string | null {
  return lookOf(username)?.image ?? null;
}

function update(username: string, change: Partial<Look>) {
  const before = known.get(username) ?? { figure: null, color: null, image: null };
  known.set(username, { ...before, ...change });
}

/** Saves the signed-in person's figure and shows it everywhere at once. */
export async function savePortrait(username: string, choice: PortraitChoice) {
  const result = await call("/avatars/set", (session) => api.avatars.set({ session, ...choice }));
  if (result.ok) update(username, choice);
  return result;
}

/** Uploads the signed-in person's profile photo (a resized data URL) and shows it everywhere at once. */
export async function saveProfilePhoto(username: string, image: string) {
  const result = await call("/photos/set-profile", (session) => api.photos["set-profile"]({ session, image }));
  if (result.ok) update(username, { image });
  return result;
}

/** Removes the signed-in person's profile photo, bringing their figure back. */
export async function removeProfilePhoto(username: string) {
  const result = await call("/photos/remove-profile", (session) => api.photos["remove-profile"]({ session }));
  if (result.ok || result.error === "NOT_FOUND") update(username, { image: null });
  return result;
}
