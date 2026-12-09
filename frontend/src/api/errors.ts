/**
 * The sentence to show when an endpoint refuses, by endpoint path and HTTP error category. The backend maps
 * every refusal to one of INVALID_REQUEST, UNAUTHORIZED, FORBIDDEN, NOT_FOUND or CONFLICT (see `appHttpPolicy`
 * in src/assembly.ts), so each sentence names the most likely cause for that category on that endpoint.
 */
const messages: Record<string, Record<string, string>> = {
  "/accounts/register": {
    INVALID_REQUEST:
      "Use a username of 3 to 32 letters, numbers, underscores or hyphens, and a password of 8 to 128 characters.",
    CONFLICT: "That username is already taken. Try another one.",
  },
  "/accounts/sign-in": {
    UNAUTHORIZED: "The username or password is incorrect.",
    INVALID_REQUEST: "Enter your username and password.",
  },
  "/profiles/create": {
    INVALID_REQUEST:
      "Check your details: graduation year, coordinates and hours must be valid, and skills and interests can't be blank.",
    CONFLICT: "You already have a profile. Edit it instead.",
  },
  "/profiles/update": {
    INVALID_REQUEST:
      "Check your details: graduation year, coordinates and hours must be valid, and skills and interests can't be blank.",
    CONFLICT: "A published profile has to stay complete. Keep a name, location, a skill and an interest.",
    NOT_FOUND: "Create your profile first.",
  },
  "/profiles/set-pitch": {
    INVALID_REQUEST: "Write a pitch before saving.",
    FORBIDDEN: "Only founders can have a startup pitch.",
    NOT_FOUND: "Create your profile first.",
  },
  "/profiles/set-needed-skills": {
    INVALID_REQUEST: "List at most 8 skills you need, none of them blank.",
    FORBIDDEN: "Only founders can list the skills they need.",
    NOT_FOUND: "Create your profile first.",
  },
  "/profiles/publish": {
    CONFLICT:
      "Finish your profile first: add a name, location, at least one skill and interest, and a pitch if you are a founder.",
    NOT_FOUND: "Create your profile first.",
    INVALID_REQUEST: "Some profile details are invalid. Check them and try again.",
  },
  "/profiles/hide": {
    CONFLICT: "Your profile is already hidden.",
    NOT_FOUND: "Create your profile first.",
  },
  "/profiles/view": {
    NOT_FOUND: "This person hasn't published a profile.",
  },
  "/recommendations/set-preferences": {
    INVALID_REQUEST: "Distance and hours must be zero or more, and preferences can't be blank.",
    NOT_FOUND: "Create your profile before setting preferences.",
  },
  "/recommendations/see-later": {
    NOT_FOUND: "This person is no longer in your feed.",
  },
  "/recommendations/return-to-feed": {
    NOT_FOUND: "This person is no longer in your saved list.",
  },
  "/matching/show-interest": {
    CONFLICT: "You already responded to this person.",
    // Self-interest is answered NOT_FOUND by the guard, so this is a note over 200 characters.
    INVALID_REQUEST: "Your note is too long. Keep it to 200 characters.",
    NOT_FOUND: "That person is no longer available.",
  },
  "/matching/pass": {
    CONFLICT: "You already responded to this person, or they are no longer in your queue.",
    INVALID_REQUEST: "You can't pass on yourself.",
    NOT_FOUND: "That person is no longer available.",
  },
  "/matching/unmatch": {
    NOT_FOUND: "You aren't matched with this person any more.",
    CONFLICT: "This match has already ended.",
  },
  "/chats/send": {
    INVALID_REQUEST: "Write a message before sending.",
    CONFLICT: "This conversation is closed, so you can't send messages any more.",
    NOT_FOUND: "This conversation no longer exists.",
  },
  "/profiles/set-role": {
    INVALID_REQUEST: "Add a startup pitch to become a founder.",
    NOT_FOUND: "Create your profile first.",
  },
  "/chats/messages": { NOT_FOUND: "This conversation no longer exists." },
  "/photos/set-profile": { INVALID_REQUEST: "Choose a JPEG, PNG, or WebP image under 350 KB." },
  "/photos/remove-profile": { NOT_FOUND: "You don't have a profile photo." },
  "/photos/add": {
    INVALID_REQUEST: "Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters.",
    CONFLICT: "You can have up to 4 gallery photos. Remove one first.",
  },
  "/photos/remove": { NOT_FOUND: "That photo is already gone." },
  "/photos/add-slide": {
    INVALID_REQUEST: "Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters.",
    CONFLICT: "You can have up to 6 pitch slides. Remove one first.",
    FORBIDDEN: "Only founders can add pitch slides.",
    NOT_FOUND: "Create your profile first.",
  },
  "/photos/remove-slide": { NOT_FOUND: "That slide is already gone." },
  "/about/set": {
    INVALID_REQUEST:
      "Check your details: links must start with https:// (LinkedIn and GitHub on their own sites), each prompt and favorite can be used once, answers can be up to 300 characters, and favorites up to 80.",
  },
  "/about/set-pitch": {
    INVALID_REQUEST:
      "Check your pitch: each answer can be up to 400 characters, team size 0 to 50, at most 4 roles, and the deck link must start with https://.",
    FORBIDDEN: "Only founders can add pitch details.",
    NOT_FOUND: "Create your profile first.",
  },
  "/notifications/mark-read": { NOT_FOUND: "That notification is already gone." },
  "/notifications/dismiss": { NOT_FOUND: "That notification is already gone." },
};

const generic: Record<string, string> = {
  UNAUTHORIZED: "Your session has ended. Sign in again.",
  TOO_MANY_REQUESTS: "You're moving quickly — wait up to a minute and try again.",
  NETWORK_ERROR: "Can't reach the server. Check your connection and try again.",
  BAD_STATUS: "The server had a problem. Try again in a moment.",
  INTERNAL_ERROR: "The server had a problem. Try again in a moment.",
};

/** The sentence to show when the endpoint at `path` returns `error`. */
export function messageFor(path: string, error: string, extra?: { retryAfter?: number }): string {
  if (error === "TOO_MANY_REQUESTS" && typeof extra?.retryAfter === "number" && extra.retryAfter > 0) {
    const seconds = Math.ceil(extra.retryAfter);
    return `You're moving quickly — try again in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`;
  }
  return messages[path]?.[error] ?? generic[error] ?? "Something went wrong. Try again.";
}
