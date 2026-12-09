import { randomUUID } from "node:crypto";
import { type Persistence, plain } from "../persistence.ts";
import { shortName } from "./names.ts";
import { MAX_INTERESTS, MAX_NEEDED_SKILLS, MAX_SKILLS } from "./skills.ts";

export type User = string;
export type Profile = string;
export type Role = "FOUNDER" | "BUILDER" | "BOTH";
export type Entries = string[];

export interface ProfileRow {
  profile: Profile;
  owner: User;
  role: Role;
  name: string;
  university: string;
  major: string;
  graduationYear: number;
  skills: Entries;
  experience: string;
  interests: Entries;
  location: string;
  latitude: number;
  longitude: number;
  availability: number;
  startupPitch?: string;
  /** Skills a founder is looking for; always empty for builders. */
  neededSkills: Entries;
  visible: boolean;
}

/** A profile as saved; profiles saved before neededSkills existed have none. */
export type SavedProfileRow = Omit<ProfileRow, "neededSkills"> & { neededSkills?: Entries };

/** The editable fields shared by createProfile and updateProfile. */
export interface ProfileFields {
  name: string;
  university: string;
  major: string;
  graduationYear: number;
  skills: Entries;
  experience: string;
  interests: Entries;
  location: string;
  latitude: number;
  longitude: number;
  availability: number;
}

/** A profile as `_getProfile` answers it: every field, plus the name others see. */
export type GetProfileRow = Omit<ProfileRow, "owner"> & { displayName: string };

export interface RecommendationDataRow {
  role: Role;
  visible: boolean;
  skills: Entries;
  neededSkills: Entries;
  interests: Entries;
  university: string;
  latitude: number;
  longitude: number;
  availability: number;
}

export interface CandidateRow {
  candidate: User;
  skills: Entries;
  neededSkills: Entries;
  interests: Entries;
  university: string;
  latitude: number;
  longitude: number;
  availability: number;
}

export const PROFILE_ALREADY_EXISTS_DETAIL = "You already have a profile.";
export const INVALID_PROFILE_DETAIL =
  "Graduation year, coordinates, availability, skills, and interests must be valid.";
export const PITCH_PROFILE_NOT_FOUND_DETAIL = "Create a profile first.";
export const PITCH_NOT_FOUNDER_DETAIL = "Only founders can have a startup pitch.";
export const EMPTY_PITCH_DETAIL = "A startup pitch must not be empty.";
export const UPDATE_PROFILE_NOT_FOUND_DETAIL = "Create a profile first.";
export const INVALID_PROFILE_UPDATE_DETAIL =
  "Graduation year, coordinates, availability, skills, and interests must be valid.";
export const UPDATE_WOULD_UNPUBLISH_DETAIL =
  "A visible profile must stay complete; hide it before removing required details.";
export const PUBLISH_PROFILE_NOT_FOUND_DETAIL = "Create a profile first.";
export const PROFILE_INCOMPLETE_DETAIL =
  "Add a name, location, at least one skill and interest, and, for founders, a startup pitch before publishing.";
export const PROFILE_NOT_VISIBLE_DETAIL = "You do not have a visible profile.";
export const ROLE_PROFILE_NOT_FOUND_DETAIL = "Create a profile first.";
export const INVALID_ROLE_DETAIL = "Choose founder, builder, or both.";
export const ROLE_PITCH_REQUIRED_DETAIL = "Add a startup pitch to become a founder as well.";
export const NEEDS_PROFILE_NOT_FOUND_DETAIL = "Create a profile first.";
export const NEEDS_NOT_FOUNDER_DETAIL = "Only founders can list the skills they need.";
export const INVALID_NEEDED_SKILLS_DETAIL = "List at most 8 needed skills, none of them empty.";

/** Refusal PROFILE_ALREADY_EXISTS. */
export class ProfileAlreadyExists extends Error {}
/** Refusal INVALID_PROFILE. */
export class InvalidProfile extends Error {}
/** Refusal PITCH_PROFILE_NOT_FOUND. */
export class PitchProfileNotFound extends Error {}
/** Refusal PITCH_NOT_FOUNDER. */
export class PitchNotFounder extends Error {}
/** Refusal EMPTY_PITCH. */
export class EmptyPitch extends Error {}
/** Refusal UPDATE_PROFILE_NOT_FOUND. */
export class UpdateProfileNotFound extends Error {}
/** Refusal INVALID_PROFILE_UPDATE. */
export class InvalidProfileUpdate extends Error {}
/** Refusal UPDATE_WOULD_UNPUBLISH. */
export class UpdateWouldUnpublish extends Error {}
/** Refusal PUBLISH_PROFILE_NOT_FOUND. */
export class PublishProfileNotFound extends Error {}
/** Refusal PROFILE_INCOMPLETE. */
export class ProfileIncomplete extends Error {}
/** Refusal PROFILE_NOT_VISIBLE. */
export class ProfileNotVisible extends Error {}
/** Refusal ROLE_PROFILE_NOT_FOUND. */
export class RoleProfileNotFound extends Error {}
/** Refusal INVALID_ROLE. */
export class InvalidRole extends Error {}
/** Refusal ROLE_PITCH_REQUIRED. */
export class RolePitchRequired extends Error {}
/** Refusal NEEDS_PROFILE_NOT_FOUND. */
export class NeedsProfileNotFound extends Error {}
/** Refusal NEEDS_NOT_FOUNDER. */
export class NeedsNotFounder extends Error {}
/** Refusal INVALID_NEEDED_SKILLS. */
export class InvalidNeededSkills extends Error {}

const ROLES: readonly Role[] = ["FOUNDER", "BUILDER", "BOTH"];

/** FOUNDER and BOTH profiles are founders: they may, and before publishing must, have a pitch. */
function isFounder(role: Role): boolean {
  return role === "FOUNDER" || role === "BOTH";
}

/**
 * Founders meet builders and other founders (co-founders); BOTH meets everyone. Two builders are
 * the only incompatible pair, because neither brings a startup.
 */
function compatible(a: Role, b: Role): boolean {
  return !(a === "BUILDER" && b === "BUILDER");
}

/** A builder's needed skills, kept from when they were a founder, are hidden and unused. */
function shownNeeds(row: { role: Role; neededSkills: Entries }): Entries {
  return isFounder(row.role) ? [...row.neededSkills] : [];
}

function isBlank(text: string): boolean {
  return text.trim().length === 0;
}

function validEntries(entries: unknown): entries is Entries {
  return (
    Array.isArray(entries) &&
    entries.every((entry) => typeof entry === "string" && !isBlank(entry))
  );
}

/** The profile data is valid (State rule: graduation year, coordinates, availability, entries). */
function validData(fields: ProfileFields): boolean {
  return (
    Number.isInteger(fields.graduationYear) &&
    fields.graduationYear > 0 &&
    Number.isFinite(fields.latitude) &&
    fields.latitude >= -90 &&
    fields.latitude <= 90 &&
    Number.isFinite(fields.longitude) &&
    fields.longitude >= -180 &&
    fields.longitude <= 180 &&
    Number.isFinite(fields.availability) &&
    fields.availability >= 0 &&
    validEntries(fields.skills) &&
    fields.skills.length <= MAX_SKILLS &&
    validEntries(fields.interests) &&
    fields.interests.length <= MAX_INTERESTS
  );
}

/** The profile is complete enough to be visible. */
function complete(row: {
  role: Role;
  name: string;
  location: string;
  skills: Entries;
  interests: Entries;
  startupPitch?: string;
}): boolean {
  return (
    !isBlank(row.name) &&
    !isBlank(row.location) &&
    row.skills.length > 0 &&
    row.interests.length > 0 &&
    (!isFounder(row.role) || row.startupPitch !== undefined)
  );
}

function pickFields(fields: ProfileFields): ProfileFields {
  return {
    name: fields.name,
    university: fields.university,
    major: fields.major,
    graduationYear: fields.graduationYear,
    skills: [...fields.skills],
    experience: fields.experience,
    interests: [...fields.interests],
    location: fields.location,
    latitude: fields.latitude,
    longitude: fields.longitude,
    availability: fields.availability,
  };
}

export interface ProfileSettingDependencies {
  /** Source of fresh opaque Profile identities. */
  freshProfile?: () => Profile;
  initial?: Iterable<SavedProfileRow>;
  /** Keeps the profiles across restarts; its saved state replaces `initial`. */
  persistence?: Persistence<{ profiles: SavedProfileRow[] }>;
}

export class ProfileSettingConcept {
  readonly #freshProfile: () => Profile;
  /** Profiles in creation order. */
  #profiles: ProfileRow[] = [];
  #byOwner = new Map<User, ProfileRow>();

  readonly #persistence: Persistence<{ profiles: SavedProfileRow[] }> | undefined;

  constructor({ freshProfile = randomUUID, initial = [], persistence }: ProfileSettingDependencies = {}) {
    this.#freshProfile = freshProfile;
    this.#persistence = persistence;
    for (const row of persistence?.initial?.profiles ?? initial) {
      const copy: ProfileRow = {
        ...row,
        skills: [...row.skills],
        interests: [...row.interests],
        neededSkills: [...(row.neededSkills ?? [])],
      };
      this.#profiles.push(copy);
      this.#byOwner.set(copy.owner, copy);
    }
  }

  createProfile(
    input: { user: User; role: Role } & ProfileFields,
  ): { profile: Profile } {
    if (this.#byOwner.has(input.user)) {
      throw new ProfileAlreadyExists(PROFILE_ALREADY_EXISTS_DETAIL);
    }
    if (!ROLES.includes(input.role) || !validData(input)) {
      throw new InvalidProfile(INVALID_PROFILE_DETAIL);
    }
    const row: ProfileRow = {
      profile: this.#freshProfile(),
      owner: input.user,
      role: input.role,
      ...pickFields(input),
      neededSkills: [],
      visible: false,
    };
    this.#profiles.push(row);
    this.#byOwner.set(row.owner, row);
    this.#changed();
    return { profile: row.profile };
  }

  setStartupPitch({ user, pitch }: { user: User; pitch: string }): Record<string, never> {
    const row = this.#byOwner.get(user);
    if (row === undefined) throw new PitchProfileNotFound(PITCH_PROFILE_NOT_FOUND_DETAIL);
    if (!isFounder(row.role)) throw new PitchNotFounder(PITCH_NOT_FOUNDER_DETAIL);
    if (typeof pitch !== "string" || isBlank(pitch)) throw new EmptyPitch(EMPTY_PITCH_DETAIL);
    row.startupPitch = pitch;
    this.#changed();
    return {};
  }

  setNeededSkills({ user, skills }: { user: User; skills: Entries }): Record<string, never> {
    const row = this.#byOwner.get(user);
    if (row === undefined) throw new NeedsProfileNotFound(NEEDS_PROFILE_NOT_FOUND_DETAIL);
    if (!isFounder(row.role)) throw new NeedsNotFounder(NEEDS_NOT_FOUNDER_DETAIL);
    if (!validEntries(skills) || skills.length > MAX_NEEDED_SKILLS) {
      throw new InvalidNeededSkills(INVALID_NEEDED_SKILLS_DETAIL);
    }
    row.neededSkills = [...skills];
    this.#changed();
    return {};
  }

  updateProfile(input: { user: User } & ProfileFields): Record<string, never> {
    const row = this.#byOwner.get(input.user);
    if (row === undefined) throw new UpdateProfileNotFound(UPDATE_PROFILE_NOT_FOUND_DETAIL);
    if (!validData(input)) throw new InvalidProfileUpdate(INVALID_PROFILE_UPDATE_DETAIL);
    const fields = pickFields(input);
    if (row.visible && !complete({ ...fields, role: row.role, startupPitch: row.startupPitch })) {
      throw new UpdateWouldUnpublish(UPDATE_WOULD_UNPUBLISH_DETAIL);
    }
    Object.assign(row, fields);
    this.#changed();
    return {};
  }

  publishProfile({ user }: { user: User }): Record<string, never> {
    const row = this.#byOwner.get(user);
    if (row === undefined) throw new PublishProfileNotFound(PUBLISH_PROFILE_NOT_FOUND_DETAIL);
    if (!complete(row)) throw new ProfileIncomplete(PROFILE_INCOMPLETE_DETAIL);
    row.visible = true;
    this.#changed();
    return {};
  }

  /**
   * Changes the role freely among FOUNDER, BUILDER and BOTH. A nonempty pitch for a founder role is
   * saved in the same step; a visible profile becoming a founder needs a pitch, stored or supplied,
   * so it stays complete. Becoming a BUILDER keeps the pitch and needed skills, hidden, for later.
   */
  setRole({ user, role, pitch }: { user: User; role: Role; pitch: string }): Record<string, never> {
    const row = this.#byOwner.get(user);
    if (row === undefined) throw new RoleProfileNotFound(ROLE_PROFILE_NOT_FOUND_DETAIL);
    if (!ROLES.includes(role)) throw new InvalidRole(INVALID_ROLE_DETAIL);
    const supplied = typeof pitch === "string" && !isBlank(pitch) ? pitch : undefined;
    if (isFounder(role)) {
      if (row.visible && row.startupPitch === undefined && supplied === undefined) {
        throw new RolePitchRequired(ROLE_PITCH_REQUIRED_DETAIL);
      }
      if (supplied !== undefined) row.startupPitch = supplied;
    }
    row.role = role;
    this.#changed();
    return {};
  }

  hideProfile({ user }: { user: User }): Record<string, never> {
    const row = this.#byOwner.get(user);
    if (row === undefined || !row.visible) throw new ProfileNotVisible(PROFILE_NOT_VISIBLE_DETAIL);
    row.visible = false;
    this.#changed();
    return {};
  }

  #changed(): void {
    this.#persistence?.save({ profiles: plain(this.#profiles) });
  }

  _getProfile({ user }: { user: User }): GetProfileRow[] {
    const row = this.#byOwner.get(user);
    if (row === undefined) return [];
    const { owner: _owner, ...rest } = row;
    const result: GetProfileRow = {
      ...rest,
      displayName: shortName(row.name),
      skills: [...row.skills],
      neededSkills: shownNeeds(row),
      interests: [...row.interests],
    };
    if (row.startupPitch === undefined || !isFounder(row.role)) delete result.startupPitch;
    return [result];
  }

  _getVisibleProfiles(): Array<{ profile: Profile; owner: User }> {
    return this.#profiles
      .filter((row) => row.visible)
      .map((row) => ({ profile: row.profile, owner: row.owner }));
  }

  _recommendationData({ user }: { user: User }): RecommendationDataRow[] {
    const row = this.#byOwner.get(user);
    if (row === undefined) return [];
    return [
      {
        role: row.role,
        visible: row.visible,
        skills: [...row.skills],
        neededSkills: shownNeeds(row),
        interests: [...row.interests],
        university: row.university,
        latitude: row.latitude,
        longitude: row.longitude,
        availability: row.availability,
      },
    ];
  }

  _visibleCandidates({ user }: { user: User }): CandidateRow[] {
    const own = this.#byOwner.get(user);
    if (own === undefined) return [];
    return this.#profiles
      .filter((row) => row.visible && row.owner !== user && compatible(own.role, row.role))
      .map((row) => ({
        candidate: row.owner,
        skills: [...row.skills],
        neededSkills: shownNeeds(row),
        interests: [...row.interests],
        university: row.university,
        latitude: row.latitude,
        longitude: row.longitude,
        availability: row.availability,
      }));
  }

  _incompatibleCandidates({ user }: { user: User }): Array<{ candidate: User }> {
    const own = this.#byOwner.get(user);
    if (own === undefined) return [];
    return this.#profiles
      // Hidden profiles too: Show interest uses this to refuse answering a pending interest.
      .filter((row) => row.owner !== user && !compatible(own.role, row.role))
      .map((row) => ({ candidate: row.owner }));
  }
}
