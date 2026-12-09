/**
 * "Why you match" reasons: short, plain sentences explaining a recommendation from what both
 * people show publicly. They follow the same signals as Recommending's score (needed skills
 * first, then shared interests, campus, and hours) but never reveal anyone's preferences or
 * coordinates. Shared by the frontend; depends only on the catalogue.
 */
import { type Catalogue, HOURS, INTERESTS, SKILLS, hoursRange, normalize } from "./skills.ts";

/** The public parts of a profile the reasons are drawn from. */
export interface FitProfile {
  role: "FOUNDER" | "BUILDER" | "BOTH";
  name: string;
  university: string;
  location: string;
  skills: readonly string[];
  interests: readonly string[];
  neededSkills: readonly string[];
  availability: number;
}

export const MAX_REASONS = 4;

const isFounder = (profile: FitProfile) => profile.role === "FOUNDER" || profile.role === "BOTH";

/** "A", "A and B", or "A, B and C". */
function list(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** The catalogue's spelling of a known entry ("js" → JavaScript), or the text as written. */
const label = (catalogue: Catalogue, text: string) => catalogue.find(text)?.name ?? text.trim();

/** Entries of `wanted` that `have` contains exactly, and how many more it only has a related skill for. */
function fit(wanted: readonly string[], have: readonly string[]) {
  const haveKeys = new Set(have.map((skill) => SKILLS.canonical(skill)));
  const haveGroups = new Set(have.map((skill) => SKILLS.groupOf(skill)).filter((group) => group !== undefined));
  const exact: string[] = [];
  let related = 0;
  for (const skill of wanted) {
    if (haveKeys.has(SKILLS.canonical(skill))) exact.push(label(SKILLS, skill));
    else {
      const group = SKILLS.groupOf(skill);
      if (group !== undefined && haveGroups.has(group)) related += 1;
    }
  }
  return { exact, related };
}

/** Up to `limit` reasons, strongest first. Empty when nothing stands out. */
export function matchReasons(viewer: FitProfile, candidate: FitProfile, limit = MAX_REASONS): string[] {
  const reasons: string[] = [];
  const first = candidate.name.trim().split(/\s+/)[0] || "They";
  const mentioned = new Set<string>();

  // Their needs you cover.
  if (isFounder(candidate) && candidate.neededSkills.length > 0) {
    const { exact, related } = fit(candidate.neededSkills, viewer.skills);
    const total = candidate.neededSkills.length;
    if (exact.length > 0 && exact.length <= 2) reasons.push(`You have ${list(exact)}, which ${first} needs`);
    else if (exact.length > 2) reasons.push(`You have ${exact.length} of the ${total} skills ${first} needs`);
    else if (related > 0) reasons.push(`You have skills related to what ${first} needs`);
    for (const skill of exact) mentioned.add(SKILLS.canonical(skill));
  }

  // Your needs they cover.
  if (isFounder(viewer) && viewer.neededSkills.length > 0) {
    const { exact, related } = fit(viewer.neededSkills, candidate.skills);
    const total = viewer.neededSkills.length;
    if (exact.length > 0 && exact.length <= 2) reasons.push(`${first} has ${list(exact)}, which you need`);
    else if (exact.length > 2) reasons.push(`${first} has ${exact.length} of the ${total} skills you need`);
    else if (related > 0) reasons.push(`${first} has skills related to what you need`);
    for (const skill of exact) mentioned.add(SKILLS.canonical(skill));
  }

  // Skills in common that no need already named.
  const viewerSkills = new Set(viewer.skills.map((skill) => SKILLS.canonical(skill)));
  const sharedSkills = candidate.skills
    .filter((skill) => {
      const key = SKILLS.canonical(skill);
      return viewerSkills.has(key) && !mentioned.has(key);
    })
    .map((skill) => label(SKILLS, skill));
  if (sharedSkills.length > 0) {
    reasons.push(
      sharedSkills.length <= 2 ? `You both know ${list(sharedSkills)}` : `You share ${sharedSkills.length} skills`,
    );
  }

  // Interests: the same ones, or failing that, the same area.
  const viewerInterests = new Set(viewer.interests.map((interest) => INTERESTS.canonical(interest)));
  const sharedInterests = candidate.interests
    .filter((interest) => viewerInterests.has(INTERESTS.canonical(interest)))
    .map((interest) => label(INTERESTS, interest));
  if (sharedInterests.length > 0) reasons.push(`You're both into ${list(sharedInterests.slice(0, 2))}`);
  else {
    const viewerAreas = new Set(viewer.interests.map((interest) => INTERESTS.groupOf(interest)));
    const area = candidate.interests.map((interest) => INTERESTS.groupOf(interest)).find((group) => group && viewerAreas.has(group));
    if (area) reasons.push(`You both care about ${area.toLowerCase()}`);
  }

  if (viewer.university.trim() && normalize(viewer.university) === normalize(candidate.university)) {
    reasons.push(`You're both at ${candidate.university.trim()}`);
  }
  if (candidate.location.trim() && normalize(viewer.location) === normalize(candidate.location)) {
    reasons.push(`You're both near ${candidate.location.trim()}`);
  }

  const range = hoursRange(candidate.availability);
  if (range === hoursRange(viewer.availability) && range !== HOURS[0]) {
    reasons.push(`You both give ${range.label} hours a week`);
  }

  return reasons.slice(0, limit);
}
