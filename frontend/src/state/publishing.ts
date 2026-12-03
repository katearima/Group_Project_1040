/**
 * What a profile still needs before it can be published. This mirrors ProfileSetting's
 * `complete` rule (src/concepts/ProfileSetting.ts), so the interface can say exactly what to
 * add instead of letting a publish be refused.
 */

export interface PublishFields {
  role: "FOUNDER" | "BUILDER" | "BOTH";
  name: string;
  location: string;
  skills: string[];
  interests: string[];
  startupPitch: string | null;
}

export interface MissingItem {
  /** What to add, in plain words. */
  label: string;
  /** The form field that fixes it, for focusing. */
  field: "pf-name" | "pf-place" | "pf-skills" | "pf-interests" | "pitch";
  /** The Profile subpage that holds that field (`#/profile/<page>`). */
  page: "basics" | "skills" | "interests" | "pitch";
}

export function missingForPublish(profile: PublishFields): MissingItem[] {
  const list: MissingItem[] = [];
  if (!profile.name.trim()) list.push({ label: "a name", field: "pf-name", page: "basics" });
  if (!profile.location.trim()) list.push({ label: "a location", field: "pf-place", page: "basics" });
  if (profile.skills.length === 0) list.push({ label: "at least one skill", field: "pf-skills", page: "skills" });
  if (profile.interests.length === 0) list.push({ label: "at least one interest", field: "pf-interests", page: "interests" });
  if ((profile.role === "FOUNDER" || profile.role === "BOTH") && profile.startupPitch === null)
    list.push({ label: "a startup pitch", field: "pitch", page: "pitch" });
  return list;
}

/** "a name, at least one skill and at least one interest" */
export function listInWords(items: MissingItem[]): string {
  const labels = items.map((item) => item.label);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

const PUBLISHED_KEY_PREFIX = "matchmaker.published.";
const memoryPublished = new Set<string>();

/** Whether this browser has already seen this user's profile published (or hidden after publishing). */
export function hasEverPublished(username: string | null | undefined): boolean {
  if (!username) return false;
  if (memoryPublished.has(username)) return true;
  try {
    return localStorage.getItem(`${PUBLISHED_KEY_PREFIX}${username}`) === "1";
  } catch {
    return false;
  }
}

/** Remember in this browser that the user's profile has been published at least once. */
export function markPublished(username: string | null | undefined): void {
  if (!username) return;
  memoryPublished.add(username);
  try {
    localStorage.setItem(`${PUBLISHED_KEY_PREFIX}${username}`, "1");
  } catch {
    // Storage can be blocked; the in-memory set handles the current tab session.
  }
}

export function publishToastMessage(firstPublish: boolean): string {
  return firstPublish ? "Your profile is live. Finding your first matches…" : "Your profile is live again.";
}
