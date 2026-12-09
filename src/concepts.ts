import { conceptSet, registerConcept } from "@mit-sdg/sync-engine/assembly";
import authenticatingSpec from "@design/concepts/Authenticating.md" with { type: "text" };
import chattingSpec from "@design/concepts/Chatting.md" with { type: "text" };
import introducingSpec from "@design/concepts/Introducing.md" with { type: "text" };
import mutualMatchingSpec from "@design/concepts/MutualMatching.md" with { type: "text" };
import notifyingSpec from "@design/concepts/Notifying.md" with { type: "text" };
import picturingSpec from "@design/concepts/Picturing.md" with { type: "text" };
import portrayingSpec from "@design/concepts/Portraying.md" with { type: "text" };
import profileSettingSpec from "@design/concepts/ProfileSetting.md" with { type: "text" };
import recommendingSpec from "@design/concepts/Recommending.md" with { type: "text" };
import sessioningSpec from "@design/concepts/Sessioning.md" with { type: "text" };
import { AuthenticatingMemoryConcept } from "./concepts/catalog/authenticating/authenticating.memory.ts";
import {
  InvalidCredentials,
  InvalidUsername,
  UsernameTaken,
  WeakPassword,
} from "./concepts/catalog/authenticating/authenticating.shared.ts";
import { SessioningMemoryConcept } from "./concepts/catalog/sessioning/sessioning.memory.ts";
import {
  SESSION_LIFETIME_MS,
  InvalidSessionLifetime,
  UnknownSession,
} from "./concepts/catalog/sessioning/sessioning.shared.ts";
import {
  ChattingConcept,
  CloseTargetNotFound,
  ConversationAlreadyClosed,
  ConversationClosed,
  ConversationExists,
  ConversationNotFound,
  ConversationWithSelf,
  EmptyChatMessage,
} from "./concepts/Chatting.ts";
import { IntroducingConcept, InvalidIntroduction, InvalidPitchDetails } from "./concepts/Introducing.ts";
import { GalleryFull, InvalidImage, NoProfilePhoto, PhotoNotFound, PicturingConcept, PitchFull } from "./concepts/Picturing.ts";
import { InvalidPortrait, PortrayingConcept } from "./concepts/Portraying.ts";
import {
  InterestAlreadyDecided,
  InterestNoteTooLong,
  InterestAlreadyMatched,
  InterestInSelf,
  MutualMatchingConcept,
  NotMatched,
  PassAfterInterest,
  PassAlreadyMatched,
  PassOnSelf,
} from "./concepts/MutualMatching.ts";
import {
  DismissTargetNotFound,
  EmptyMessage,
  NotifyingConcept,
  ReadTargetDismissed,
  ReadTargetNotFound,
} from "./concepts/Notifying.ts";
import {
  EmptyPitch,
  InvalidRole,
  InvalidProfile,
  InvalidNeededSkills,
  InvalidProfileUpdate,
  NeedsNotFounder,
  NeedsProfileNotFound,
  PitchNotFounder,
  PitchProfileNotFound,
  ProfileAlreadyExists,
  ProfileIncomplete,
  ProfileNotVisible,
  ProfileSettingConcept,
  PublishProfileNotFound,
  RolePitchRequired,
  RoleProfileNotFound,
  UpdateProfileNotFound,
  UpdateWouldUnpublish,
} from "./concepts/ProfileSetting.ts";
import {
  DeactivateRecommendationNotFound,
  InterestRecommendationNotFound,
  InvalidPreferences,
  InvalidRecommendationData,
  NotInFeed,
  NotSaved,
  PassRecommendationNotFound,
  RecommendationAlreadyDecided,
  RecommendingConcept,
  SelfRecommendation,
} from "./concepts/Recommending.ts";

const authenticating = registerConcept({
  class: AuthenticatingMemoryConcept,
  spec: authenticatingSpec,
  refusals: {
    INVALID_USERNAME: InvalidUsername,
    WEAK_PASSWORD: WeakPassword,
    USERNAME_TAKEN: UsernameTaken,
    INVALID_CREDENTIALS: InvalidCredentials,
  },
});

const sessioning = registerConcept({
  class: SessioningMemoryConcept,
  spec: sessioningSpec,
  refusals: {
    INVALID_SESSION_LIFETIME: InvalidSessionLifetime,
    UNKNOWN_SESSION: UnknownSession,
  },
});

const mutualMatching = registerConcept({
  class: MutualMatchingConcept,
  spec: mutualMatchingSpec,
  refusals: {
    INTEREST_IN_SELF: InterestInSelf,
    INTEREST_ALREADY_MATCHED: InterestAlreadyMatched,
    INTEREST_ALREADY_DECIDED: InterestAlreadyDecided,
    INTEREST_NOTE_TOO_LONG: InterestNoteTooLong,
    PASS_ON_SELF: PassOnSelf,
    PASS_ALREADY_MATCHED: PassAlreadyMatched,
    PASS_AFTER_INTEREST: PassAfterInterest,
    NOT_MATCHED: NotMatched,
  },
});

const notifying = registerConcept({
  class: NotifyingConcept,
  spec: notifyingSpec,
  refusals: {
    EMPTY_MESSAGE: EmptyMessage,
    READ_TARGET_NOT_FOUND: ReadTargetNotFound,
    READ_TARGET_DISMISSED: ReadTargetDismissed,
    DISMISS_TARGET_NOT_FOUND: DismissTargetNotFound,
  },
});

const profileSetting = registerConcept({
  class: ProfileSettingConcept,
  spec: profileSettingSpec,
  refusals: {
    PROFILE_ALREADY_EXISTS: ProfileAlreadyExists,
    INVALID_PROFILE: InvalidProfile,
    PITCH_PROFILE_NOT_FOUND: PitchProfileNotFound,
    PITCH_NOT_FOUNDER: PitchNotFounder,
    EMPTY_PITCH: EmptyPitch,
    ROLE_PROFILE_NOT_FOUND: RoleProfileNotFound,
    INVALID_ROLE: InvalidRole,
    ROLE_PITCH_REQUIRED: RolePitchRequired,
    NEEDS_PROFILE_NOT_FOUND: NeedsProfileNotFound,
    NEEDS_NOT_FOUNDER: NeedsNotFounder,
    INVALID_NEEDED_SKILLS: InvalidNeededSkills,
    UPDATE_PROFILE_NOT_FOUND: UpdateProfileNotFound,
    INVALID_PROFILE_UPDATE: InvalidProfileUpdate,
    UPDATE_WOULD_UNPUBLISH: UpdateWouldUnpublish,
    PUBLISH_PROFILE_NOT_FOUND: PublishProfileNotFound,
    PROFILE_INCOMPLETE: ProfileIncomplete,
    PROFILE_NOT_VISIBLE: ProfileNotVisible,
  },
});

const recommending = registerConcept({
  class: RecommendingConcept,
  spec: recommendingSpec,
  refusals: {
    INVALID_PREFERENCES: InvalidPreferences,
    SELF_RECOMMENDATION: SelfRecommendation,
    INVALID_RECOMMENDATION_DATA: InvalidRecommendationData,
    NOT_IN_FEED: NotInFeed,
    NOT_SAVED: NotSaved,
    PASS_RECOMMENDATION_NOT_FOUND: PassRecommendationNotFound,
    INTEREST_RECOMMENDATION_NOT_FOUND: InterestRecommendationNotFound,
    RECOMMENDATION_ALREADY_DECIDED: RecommendationAlreadyDecided,
    DEACTIVATE_RECOMMENDATION_NOT_FOUND: DeactivateRecommendationNotFound,
  },
});

const chatting = registerConcept({
  class: ChattingConcept,
  spec: chattingSpec,
  refusals: {
    CONVERSATION_WITH_SELF: ConversationWithSelf,
    CONVERSATION_EXISTS: ConversationExists,
    CONVERSATION_NOT_FOUND: ConversationNotFound,
    CONVERSATION_CLOSED: ConversationClosed,
    EMPTY_MESSAGE: EmptyChatMessage,
    CLOSE_TARGET_NOT_FOUND: CloseTargetNotFound,
    CONVERSATION_ALREADY_CLOSED: ConversationAlreadyClosed,
  },
});

const portraying = registerConcept({
  class: PortrayingConcept,
  spec: portrayingSpec,
  refusals: { INVALID_PORTRAIT: InvalidPortrait },
});

const picturing = registerConcept({
  class: PicturingConcept,
  spec: picturingSpec,
  refusals: {
    INVALID_IMAGE: InvalidImage,
    NO_PROFILE_PHOTO: NoProfilePhoto,
    GALLERY_FULL: GalleryFull,
    PITCH_FULL: PitchFull,
    PHOTO_NOT_FOUND: PhotoNotFound,
  },
});

const introducing = registerConcept({
  class: IntroducingConcept,
  spec: introducingSpec,
  refusals: { INVALID_INTRODUCTION: InvalidIntroduction, INVALID_PITCH_DETAILS: InvalidPitchDetails },
});

/** Computations declared by the approved design documents. */
const computations = {
  // Registered so the authored `currentInstant` declaration resolves. Compositions bind the
  // flow's instant with the framework's `now(...)`, which is read once per flow; no flow
  // invokes this function.
  currentInstant: (_input: Record<string, never>): Date => new Date(),
  sessionLifetime: (_input: Record<string, never>): number => SESSION_LIFETIME_MS,
  profileLink: ({ user }: { user: string }): string => `/profile/${user}`,
  matchesLink: (_input: { user: string }): string => "/matches",
  conversationLink: ({ conversation }: { conversation: string }): string =>
    `/chats/${conversation}`,
  messagePreview: ({ content }: { content: unknown }): string => {
    // A client can send a note that isn't text (null, a number); MutualMatching keeps it empty too.
    const text = typeof content === "string" ? content.replace(/\s+/g, " ").trim() : "";
    const chars = Array.from(text);
    return chars.length > 120 ? `${chars.slice(0, 120).join("").trimEnd()}…` : text;
  },
  numberSupplied: ({ value }: { value?: number | null }): boolean =>
    typeof value === "number",
};

export const applicationConceptSet = conceptSet(
  {
    Authenticating: authenticating,
    Sessioning: sessioning,
    MutualMatching: mutualMatching,
    Notifying: notifying,
    ProfileSetting: profileSetting,
    Recommending: recommending,
    Chatting: chatting,
    Portraying: portraying,
    Picturing: picturing,
    Introducing: introducing,
  },
  computations,
);
export const { concepts } = applicationConceptSet;
