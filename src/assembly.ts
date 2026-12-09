import { assemble } from "@mit-sdg/sync-engine/assembly";
import { httpPolicy } from "@mit-sdg/sync-engine-http/policy";
import type { Db } from "mongodb";
import { composition } from "./composition.ts";
import { applicationConceptSet } from "./concepts.ts";
import { AuthenticatingMemoryConcept } from "./concepts/catalog/authenticating/authenticating.memory.ts";
import { SessioningMongoConcept } from "./concepts/catalog/sessioning/sessioning.mongo.ts";
import { ChattingConcept } from "./concepts/Chatting.ts";
import { IntroducingConcept } from "./concepts/Introducing.ts";
import { MutualMatchingConcept } from "./concepts/MutualMatching.ts";
import { NotifyingConcept } from "./concepts/Notifying.ts";
import { PicturingConcept } from "./concepts/Picturing.ts";
import { PortrayingConcept } from "./concepts/Portraying.ts";
import { ProfileSettingConcept, type SavedProfileRow } from "./concepts/ProfileSetting.ts";
import { RecommendingConcept } from "./concepts/Recommending.ts";
import { db } from "./db.ts";
import { openPersistence } from "./persistence.ts";

type SavedAs<C extends new (...args: never[]) => unknown> = NonNullable<
  NonNullable<ConstructorParameters<C>[0]>["persistence"]
>;
type Saved<C extends new (...args: never[]) => unknown> =
  SavedAs<C> extends { save(state: infer S): void } ? S : never;

/** The saved state of the concepts that survive a restart. Sessions are kept by token digest, so a restart signs no one out. */
export interface AppStores {
  Authenticating?: SavedAs<typeof AuthenticatingMemoryConcept>;
  Sessioning?: SessioningMongoConcept;
  ProfileSetting?: SavedAs<typeof ProfileSettingConcept>;
  MutualMatching?: SavedAs<typeof MutualMatchingConcept>;
  Notifying?: SavedAs<typeof NotifyingConcept>;
  Recommending?: SavedAs<typeof RecommendingConcept>;
  Portraying?: SavedAs<typeof PortrayingConcept>;
  Introducing?: SavedAs<typeof IntroducingConcept>;
}

/** Adds the pairs excluded by the old role rule and keeps decisions recorded before the change. */
function* founderRecommendations(profiles: SavedProfileRow[], matching: MutualMatchingConcept) {
  const founders = profiles.filter((profile) => profile.visible && profile.role === "FOUNDER");
  for (const viewer of founders) {
    for (const candidate of founders) {
      if (viewer.owner === candidate.owner) continue;
      yield {
        input: {
          viewer: viewer.owner,
          candidate: candidate.owner,
          viewerSkills: viewer.skills,
          viewerNeededSkills: viewer.neededSkills ?? [],
          viewerInterests: viewer.interests,
          viewerUniversity: viewer.university,
          viewerLatitude: viewer.latitude,
          viewerLongitude: viewer.longitude,
          viewerAvailability: viewer.availability,
          candidateSkills: candidate.skills,
          candidateNeededSkills: candidate.neededSkills ?? [],
          candidateInterests: candidate.interests,
          candidateUniversity: candidate.university,
          candidateLatitude: candidate.latitude,
          candidateLongitude: candidate.longitude,
          candidateAvailability: candidate.availability,
        },
        status: matching._decision({ from: viewer.owner, to: candidate.owner })[0]?.status,
      };
    }
  }
}

/** Each saved profile's current recommendation data, for rescoring saved recommendations at startup. */
function currentRecommendationData(profiles: SavedProfileRow[]) {
  const byOwner = new Map(profiles.map((profile) => [profile.owner, profile]));
  return (user: string) => {
    const profile = byOwner.get(user);
    if (profile === undefined) return undefined;
    return {
      skills: profile.skills,
      // A builder keeps needed skills from when they were a founder, hidden and unused.
      neededSkills: profile.role === "BUILDER" ? [] : (profile.neededSkills ?? []),
      interests: profile.interests,
      university: profile.university,
      latitude: profile.latitude,
      longitude: profile.longitude,
      availability: profile.availability,
    };
  };
}

/** Loads each concept's saved state from MongoDB. Call `flush` before the process exits. */
export async function openStores(database: Db = db): Promise<{ stores: AppStores; flush: () => Promise<void> }> {
  const opened = {
    Authenticating: await openPersistence<Saved<typeof AuthenticatingMemoryConcept>>(database, "Authenticating"),
    ProfileSetting: await openPersistence<Saved<typeof ProfileSettingConcept>>(database, "ProfileSetting"),
    MutualMatching: await openPersistence<Saved<typeof MutualMatchingConcept>>(database, "MutualMatching"),
    Notifying: await openPersistence<Saved<typeof NotifyingConcept>>(database, "Notifying"),
    Recommending: await openPersistence<Saved<typeof RecommendingConcept>>(database, "Recommending"),
    Portraying: await openPersistence<Saved<typeof PortrayingConcept>>(database, "Portraying"),
    Introducing: await openPersistence<Saved<typeof IntroducingConcept>>(database, "Introducing"),
  } satisfies Required<Omit<AppStores, "Sessioning">>;
  return {
    stores: { ...opened, Sessioning: new SessioningMongoConcept(database) },
    flush: async () => {
      await Promise.all(Object.values(opened).map((each) => each.flush()));
    },
  };
}

/**
 * Assembles the application. Chatting and Picturing are stored in MongoDB: `database` defaults to the
 * project database in `src/db.ts`, and tests pass a fresh one. With openStores, Sessioning reads
 * and writes active tokens directly in that database. The other stateful concepts
 * keep their state in memory and save a snapshot through `stores` (see `openStores`);
 * without `stores` they start empty and forget everything on restart.
 */
export function assembleApplication({ database = db, stores = {} }: { database?: Db; stores?: AppStores } = {}) {
  const matching = new MutualMatchingConcept({ persistence: stores.MutualMatching });
  const savedProfiles = stores.ProfileSetting?.initial?.profiles ?? [];
  return assemble({
    conceptSet: applicationConceptSet,
    instances: {
      ...applicationConceptSet.implementations(),
      Chatting: new ChattingConcept(database),
      Picturing: new PicturingConcept(database),
      ...(stores.Authenticating && {
        Authenticating: new AuthenticatingMemoryConcept({ persistence: stores.Authenticating }),
      }),
      ...(stores.Sessioning && { Sessioning: stores.Sessioning }),
      ...(stores.ProfileSetting && {
        ProfileSetting: new ProfileSettingConcept({ persistence: stores.ProfileSetting }),
      }),
      MutualMatching: matching,
      ...(stores.Notifying && { Notifying: new NotifyingConcept({ persistence: stores.Notifying }) }),
      Recommending: new RecommendingConcept({
        persistence: stores.Recommending,
        missingRecommendations: founderRecommendations(savedProfiles, matching),
        currentData: currentRecommendationData(savedProfiles),
        decided: (viewer, candidate) => matching._decision({ from: viewer, to: candidate })[0]?.status,
      }),
      ...(stores.Portraying && { Portraying: new PortrayingConcept({ persistence: stores.Portraying }) }),
      ...(stores.Introducing && { Introducing: new IntroducingConcept({ persistence: stores.Introducing }) }),
    },
    composition,
  });
}

/** HTTP projection policy: caller-visible refusal codes and their public categories. */
export const appHttpPolicy = httpPolicy({
  // Endpoints are served under /api (e.g. /api/accounts/register), so they never collide
  // with the frontend's page paths such as /matches or /chats/<id>.
  basePath: "/api",
  // Photo uploads carry a resized image (the browser shrinks them; Picturing caps them at
  // 360,000 bytes decoded, about 480 KB as base64). Every other endpoint takes a few short
  // strings. The package has one global limit, so it fits the largest upload.
  limits: { requestBodyBytes: 512 * 1024 },
  // INVALID_SESSION_LIFETIME is deliberately unmapped: it signals server misconfiguration,
  // not a caller mistake, so it stays an internal error.
  publicErrors: {
    INVALID_USERNAME: "INVALID_REQUEST",
    WEAK_PASSWORD: "INVALID_REQUEST",
    USERNAME_TAKEN: "CONFLICT",
    INVALID_CREDENTIALS: "UNAUTHORIZED",
    UNKNOWN_SESSION: "UNAUTHORIZED",
    INTEREST_IN_SELF: "INVALID_REQUEST",
    INTEREST_ALREADY_MATCHED: "CONFLICT",
    INTEREST_ALREADY_DECIDED: "CONFLICT",
    INTEREST_NOTE_TOO_LONG: "INVALID_REQUEST",
    NO_INCOMING_INTEREST: "CONFLICT",
    PASS_ON_SELF: "INVALID_REQUEST",
    PASS_ALREADY_MATCHED: "CONFLICT",
    PASS_AFTER_INTEREST: "CONFLICT",
    NOT_MATCHED: "NOT_FOUND",
    READ_TARGET_NOT_FOUND: "NOT_FOUND",
    READ_TARGET_DISMISSED: "CONFLICT",
    DISMISS_TARGET_NOT_FOUND: "NOT_FOUND",
    EMPTY_MESSAGE: "INVALID_REQUEST",
    // ProfileSetting
    PROFILE_ALREADY_EXISTS: "CONFLICT",
    INVALID_PROFILE: "INVALID_REQUEST",
    PITCH_PROFILE_NOT_FOUND: "NOT_FOUND",
    PITCH_NOT_FOUNDER: "FORBIDDEN",
    EMPTY_PITCH: "INVALID_REQUEST",
    UPDATE_PROFILE_NOT_FOUND: "NOT_FOUND",
    INVALID_PROFILE_UPDATE: "INVALID_REQUEST",
    UPDATE_WOULD_UNPUBLISH: "CONFLICT",
    PUBLISH_PROFILE_NOT_FOUND: "NOT_FOUND",
    PROFILE_INCOMPLETE: "CONFLICT",
    PROFILE_NOT_VISIBLE: "CONFLICT",
    NO_PROFILE: "NOT_FOUND",
    ROLE_PROFILE_NOT_FOUND: "NOT_FOUND",
    INVALID_ROLE: "INVALID_REQUEST",
    ROLE_PITCH_REQUIRED: "INVALID_REQUEST",
    NEEDS_PROFILE_NOT_FOUND: "NOT_FOUND",
    NEEDS_NOT_FOUNDER: "FORBIDDEN",
    INVALID_NEEDED_SKILLS: "INVALID_REQUEST",
    // Recommending
    INVALID_PREFERENCES: "INVALID_REQUEST",
    PREFERENCES_NEED_PROFILE: "NOT_FOUND",
    SELF_RECOMMENDATION: "INVALID_REQUEST",
    INVALID_RECOMMENDATION_DATA: "INVALID_REQUEST",
    NOT_IN_FEED: "NOT_FOUND",
    NOT_SAVED: "NOT_FOUND",
    PASS_RECOMMENDATION_NOT_FOUND: "NOT_FOUND",
    INTEREST_RECOMMENDATION_NOT_FOUND: "NOT_FOUND",
    RECOMMENDATION_ALREADY_DECIDED: "CONFLICT",
    DEACTIVATE_RECOMMENDATION_NOT_FOUND: "NOT_FOUND",
    // Chatting (EMPTY_MESSAGE is shared with Notifying above)
    CONVERSATION_WITH_SELF: "INVALID_REQUEST",
    CONVERSATION_EXISTS: "CONFLICT",
    CONVERSATION_NOT_FOUND: "NOT_FOUND",
    CONVERSATION_CLOSED: "CONFLICT",
    CLOSE_TARGET_NOT_FOUND: "NOT_FOUND",
    CONVERSATION_ALREADY_CLOSED: "CONFLICT",
    // Portraying
    INVALID_PORTRAIT: "INVALID_REQUEST",
    NO_PORTRAIT: "NOT_FOUND",
    // Picturing
    INVALID_IMAGE: "INVALID_REQUEST",
    NO_PROFILE_PHOTO: "NOT_FOUND",
    GALLERY_FULL: "CONFLICT",
    PITCH_FULL: "CONFLICT",
    PHOTO_NOT_FOUND: "NOT_FOUND",
    NO_PHOTO: "NOT_FOUND",
    // Introducing
    INVALID_INTRODUCTION: "INVALID_REQUEST",
    INVALID_PITCH_DETAILS: "INVALID_REQUEST",
    PITCH_DETAILS_NOT_FOUNDER: "FORBIDDEN",
    SLIDES_NOT_FOUNDER: "FORBIDDEN",
    NO_INTRODUCTION: "NOT_FOUND",
  },
});
