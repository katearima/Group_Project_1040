import { reactive } from "vue";
import { api } from "../api/client.ts";
import { call } from "./session.ts";

export interface PortraitChoice {
  emoji: string;
  color: string;
}

/**
 * Portraits by username, fetched once per page load and shared by every avatar. `null` means the person has
 * no portrait (or it could not be read), so the default picture shows; a missing key means not asked yet.
 */
const known = reactive(new Map<string, PortraitChoice | null>());
const pending = new Set<string>();

async function fetchPortrait(username: string) {
  pending.add(username);
  const result = await call<PortraitChoice>("/avatars/get", (session) => api.avatars.get({ session, user: username }));
  pending.delete(username);
  known.set(username, result.ok ? { emoji: result.data.emoji, color: result.data.color } : null);
}

/** The person's portrait, or null for the default picture. Asks the server the first time. */
export function portraitOf(username: string): PortraitChoice | null {
  if (!known.has(username) && !pending.has(username)) void fetchPortrait(username);
  return known.get(username) ?? null;
}

/** Saves the signed-in person's portrait and shows it everywhere at once. */
export async function savePortrait(username: string, choice: PortraitChoice) {
  const result = await call("/avatars/set", (session) => api.avatars.set({ session, ...choice }));
  if (result.ok) known.set(username, { ...choice });
  return result;
}
