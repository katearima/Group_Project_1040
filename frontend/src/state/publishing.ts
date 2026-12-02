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
}

export function missingForPublish(profile: PublishFields): MissingItem[] {
  const list: MissingItem[] = [];
  if (!profile.name.trim()) list.push({ label: "a name", field: "pf-name" });
  if (!profile.location.trim()) list.push({ label: "a location", field: "pf-place" });
  if (profile.skills.length === 0) list.push({ label: "at least one skill", field: "pf-skills" });
  if (profile.interests.length === 0) list.push({ label: "at least one interest", field: "pf-interests" });
  if ((profile.role === "FOUNDER" || profile.role === "BOTH") && profile.startupPitch === null)
    list.push({ label: "a startup pitch", field: "pitch" });
  return list;
}

/** "a name, at least one skill and at least one interest" */
export function listInWords(items: MissingItem[]): string {
  const labels = items.map((item) => item.label);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}
