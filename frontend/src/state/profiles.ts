import { reactive, watch } from "vue";
import { api } from "../api/client.ts";
import { call, useSession } from "./session.ts";

/** What `/profiles/view` answers about another person: their location name, never coordinates. */
export interface PublicProfile {
  role: "FOUNDER" | "BUILDER" | "BOTH";
  name: string;
  university: string;
  major: string;
  graduationYear: number;
  skills: string[];
  experience: string;
  interests: string[];
  location: string;
  availability: number;
  startupPitch: string | null;
  /** Skills a founder is looking for; empty for builders. */
  neededSkills: string[];
}

/** A loaded profile, or "missing" when the person has no published profile. */
export type ProfileState = PublicProfile | "missing";

/** A "missing" answer is rechecked after this long, since the person may publish meanwhile. */
const MISSING_TTL_MS = 30_000;
/** Failed loads (network, rate limit, server error) retry this many times, this far apart. */
const RETRIES = 3;
const RETRY_DELAY_MS = 4_000;

const cache = reactive(new Map<string, ProfileState>());
const missingSince = new Map<string, number>();
const pending = new Map<string, Promise<ProfileState | undefined>>();
const retries = new Map<string, ReturnType<typeof setTimeout>>();

// Profiles belong to the visit of one signed-in account: start fresh when the session changes.
const { state } = useSession();
watch(
  () => state.session,
  () => {
    cache.clear();
    missingSince.clear();
    pending.clear();
    for (const timer of retries.values()) clearTimeout(timer);
    retries.clear();
  },
);

/**
 * Loads someone's public profile and shares it between every view that shows them (the
 * Discover deck, the queue, the profile sheet). A loaded profile is reused for the visit; a
 * "missing" answer is rechecked after a while; a failed request retries on its own, so a
 * card never waits on a transient error. `force` reloads it.
 */
export function loadProfile(user: string, force = false, attempt = 0): Promise<ProfileState | undefined> {
  const known = cache.get(user);
  const fresh = known !== "missing" || Date.now() - (missingSince.get(user) ?? 0) < MISSING_TTL_MS;
  if (known && fresh && !force) return Promise.resolve(known);
  const running = pending.get(user);
  if (running) return running;
  const session = state.session;
  const request = call<PublicProfile>("/profiles/view", (token) => api.profiles.view({ session: token, other: user })).then(
    (result) => {
      pending.delete(user);
      if (state.session !== session) return undefined; // Signed out or switched accounts meanwhile.
      if (result.ok) {
        cache.set(user, result.data);
        missingSince.delete(user);
      } else if (result.error === "NOT_FOUND") {
        cache.set(user, "missing");
        missingSince.set(user, Date.now());
      } else if (result.error !== "UNAUTHORIZED" && attempt < RETRIES && !retries.has(user)) {
        retries.set(
          user,
          setTimeout(() => {
            retries.delete(user);
            void loadProfile(user, true, attempt + 1);
          }, RETRY_DELAY_MS),
        );
      }
      return cache.get(user);
    },
  );
  pending.set(user, request);
  return request;
}

/** The cached profile for `user`, if it has loaded. */
export function profileOf(user: string): ProfileState | undefined {
  return cache.get(user);
}

/** The display name for `user`: their profile name once loaded, otherwise the username. */
export function nameOf(user: string): string {
  const known = cache.get(user);
  return known && known !== "missing" ? known.name : user;
}

export const ROLE_LABEL: Record<PublicProfile["role"], string> = {
  FOUNDER: "Founder",
  BUILDER: "Builder",
  BOTH: "Founder and builder",
};
