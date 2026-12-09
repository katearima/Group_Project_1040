# MatchUP

MatchUP matches student founders with student builders (the `matchmaker.*` localStorage keys
keep the old name on purpose, so a rename never signs anyone out). Built on `@mit-sdg/sync-engine` (concept
design: independent concepts wired together by declarative syncs/endpoints). 6.104 team
project; product spec in `documentation/concept-design.md`.

## Commands

```bash
bun install
bun run db:up            # start MongoDB (podman compose); needed by bun test and the app
bun test                 # concept unit tests + HTTP integration tests (fresh Mongo DB per test)
bun run check            # sync-engine source/config check + artifacts check + tsc
bun run check:design     # authored design grammar check
bun run generate         # regenerate generated/ (after design, composition or HTTP policy changes)
bun run start            # API under /api, /health, and frontend/dist, on HOST:PORT (default localhost:8080)
bun run dev:frontend     # Vite dev server on :5173, proxying /api/* to the backend on :8080
bun run build            # build the frontend into frontend/dist
bun run preview          # build, then serve the whole app on :3000 the way the platform does
bun run seed             # add the sample people in scripts/seed-people.ts to a running app
```

Run `bun install` in `frontend/` too. Copy `.env.example` to `.env` (gitignored) for
`MONGODB_URL` and `SEED_PASSWORD`; Bun loads it for tests, checks and the seed script. `bun run check` also type-checks the frontend
(`vue-tsc`). The platform ignores `compose.yaml`; it only provides local MongoDB (`bun run db:up`).

## Layout

- `documentation/concept-design.md`: team's prose concept design (product authority).
- `design/`: authored sync-engine contracts, checked by the framework.
  - `concepts/<Gerund>.md`: one per concept (state, actions, refusal codes, queries).
  - `compositions/*.md`: endpoints, reactions, computations; `endpoints` fences fix paths.
  - `types.md`: instance inventory and shared computations.
- `src/concepts/*.ts`: concept classes (one per design concept) with `*.test.ts`.
- `src/concepts/catalog/`: Authenticating and Sessioning copied from `sync-engine-catalog`.
- `src/concepts.ts`: registers concepts, refusal→error-class maps, and computations.
- `src/compositions/*.ts`: endpoint/reaction code, one file per design composition.
- `src/assembly.ts`: assembly plus the HTTP policy (`appHttpPolicy`).
- `src/main.ts`: Bun host. `/api/*` goes to the `@mit-sdg/sync-engine-http` handler (with the
  rate limiter), `/health` answers `{ status: "ok" }` only if a MongoDB read succeeds (503 otherwise), and every other GET is served from `frontend/dist`
  with `index.html` as the fallback (`serveSite`).
- `generated/`: produced by `bun run generate`; never edit by hand.
- `frontend/`: Vue 3 + Vite app (set up after the conceptbox example). `src/api/client.ts` is
  the typed sync-engine HTTP client over `generated/wire.ts` (`AppWireHttp`), calling
  `/api/...` on the page's own origin; the dev server forwards `/api` to :8080 unchanged.
  The look is "Eggshell" (`src/styles/tokens.css`): warm paper surfaces, hairlines, Geist
  300 headlines, Inter body, Geist Mono labels, black pill buttons. Strong color appears only
  in visuals: each person's avatar, stickers (`Sticker.vue`), the sign-in ribbon and marquee.
  The one exception is the role buttons (`RolePicker.vue`): Founder in flame and Builder in cobalt
  (`--role-founder`, `--role-builder` and their tints), a user study change.
  Show interest buttons (Discover, Matches' "Show interest back") are violet: `.btn.interest` with `--interest`.
  Behind every page sits one fixed pale blue shape (`body::before` in `base.css`, `--backdrop` tokens); in-page
  profiles (`.person.flow`, Discover's `.person-card`) are transparent so it shows through.
  The person page (`PersonProfile.vue`, plus Discover's action bar and `MatchMoment.vue`) uses the
  "Sheet" look in Taupe and olive: Archivo at normal width and weight 500–600 (`--font-wide`) for the name and
  section titles, one light tone (`--sheet-tone`) with a deeper line color (`--sheet-line`), and the
  olive `--match-*` tokens only for what matches the viewer; no stickers there.
  The app is light only. Use tokens, never raw colors, for chrome: `--on-ink` for text on an ink fill,
  `--state-hover`/`--state-press` for hover and press, `--scrim`, `--bar-glass`, `--raised`.
  Text tokens meet WCAG AA on canvas, band and plate; small controls get a `--hit` (44 px) tap area.
  Every button waiting on the server sets `aria-busy` (with `disabled`; where several wait together, only the pressed one is busy): `components.css` keeps it solid
  with a spinner and a progress cursor, so only buttons that truly can't be pressed fade with the
  not-allowed cursor. Publish and hide go through `useVisibility` (`src/state/visibility.ts`), shared by
  the Overview and the "Visibility" subpage (`ProfileVisibility.vue`); the menu's status chip links there.
  Message drafts are kept per conversation in `sessionStorage` (`matchmaker.draft.<user>.<id>`).
  Avatars (`src/components/Avatar.vue`) draw a professional headshot figure
  (`src/components/Figure.vue`: blazer, collar, eyes, a hairstyle, optional glasses) with the
  face in a palette color, never a skin tone (team decision: avatars must not show race). People
  pick a figure and color (Portraying); until then `defaultPortrait(username)` picks one from a
  hash. An uploaded profile photo (Picturing) wins over both. `src/state/portraits.ts` fetches
  each username's look (figure and photo, one `/avatars/get` read) once per page load; the
  picker is `src/components/AvatarPicker.vue`, on the Profile tab's "Profile picture" subpage
  (`ProfilePicture.vue`: "Drawn figure" or "Photo"). The figure catalogue
  (`HAIRSTYLES`, `PORTRAIT_FIGURES`), palette and default live in `src/concepts/portraits.ts`,
  imported by both the concept and the frontend (allowed in `frontend/vite.config.ts`
  `server.fs.allow` and `tsconfig.app.json`).
  The Profile tab is a side menu of subpages at `#/profile/<id>` (`src/views/profile/sections.ts`
  lists them: overview, visibility, basics, role, skills, interests, picture, about, gallery, pitch for founders,
  preferences, preview); on phones the Overview list is the menu. Basics,
  Skills & experience and Interests are `ProfileForm.vue` with a `part` prop: it shows only that
  part but always sends the whole profile to `/profiles/update`, and is keyed by a load counter so
  unsaved edits never ride along. `missingForPublish` names each item's subpage (`page`).
  The Profile tab also has "About you" (`AboutForm.vue`: pronouns dropdown with a custom
  option, languages, links, up to 3 prompts, up to 3 favorites from the 12 categories in
  `FAVORITES` in `src/concepts/prompts.ts` (shown with icons from `src/state/favorites.ts`;
  display only, never matched on), what I'm looking for including work mode and
  compensation) and "Gallery" (`GalleryEditor.vue`: up to 4 photos at most 1200 px). Founders
  get a pitch builder on the "Startup pitch" subpage (`ProfilePitch.vue`): the one-liner, pitch slides
  (`PitchSlidesEditor.vue`: up to 6 at most 1600 px), problem/solution/traction/team/roles/deck
  link (`PitchDetailsForm.vue`), and needed skills. Photos are resized in the browser by
  `src/state/images.ts` (profile photo: a 320 px square JPEG).
  Skills, interests, needed skills and preferred skills/interests are picked from the catalogue
  in `src/concepts/skills.ts` (`SkillPicker.vue`: type-to-filter by word prefix and alias,
  grouped list, custom entries allowed). University suggests `UNIVERSITIES` (a datalist; free text allowed) and notes text that
  `looksLikePlace`, both in `src/state/places.ts`. Sign-up (`AuthScreen.vue`) checks the Authenticating
  username and password rules in the browser so each error shows under its own field (`.field-error`);
  `register`/`signIn` return a `Refusal` (category and sentence). Locations are picked via `PlacePicker.vue`
  (searchable Boston-area presets in `src/state/places.ts` with bounded-Voronoi circle
  snapping) or `LocationMapModal.vue` (Leaflet + OpenStreetMap modal with preset dropdown,
  submit-only search, explicit geolocation, 3-decimal custom rounding, dynamic area circles, and
  read-only area labels). Hours are chosen as ranges (`HOURS`); a profile stores
  the range's middle value and a preference its lower bound, and `hoursRange` labels any stored
  number. `src/concepts/reasons.ts` builds the "Why you match" chips on profile cards from
  public fields only.
  `PersonProfile.vue` loads the active profile's introduction (and a founder's pitch slides)
  first and fetches gallery photos near their position in the scroll area. The Profile tab loads the owner's data from the
  `mine` endpoints. `copyIntroduction` uses JSON to copy Vue's reactive form values.
  Pages are in `src/views/` (Auth, Discover, Matches, Messages, Profile), shared pieces in
  `src/components/`, and state in `src/state/` (session in `localStorage`, hash navigation,
  polling, toasts, `profiles.ts` caching `/profiles/view` per visit, `chats.ts` finding a
  match's conversation by username). `PersonProfile.vue` is the scrolling profile: a fit callout, three columns
  (portrait, the name ("Lena O.") heading the introduction and studies, needs or skills and availability), a torn band with what they're
  building, then the pitch, their words and the rest; a slim bar with name, fit and a progress line
  pins once the name scrolls away, and later sections slide in. It is a size container: the columns
  follow the profile's own width (container queries), not the window's. With `flow` (Discover, the Profile "How others
  see you" subpage) it lies in the page and the window scrolls, its header pinned under the top
  bar (`--bar-height`, kept current by `AppShell.vue`); without it (`ProfileSheet.vue`, someone
  else's profile from Matches and Messages) it scrolls inside its own box. Pinned elements need
  ancestors without `overflow: hidden` (use `overflow: clip`). When the next person comes up, Discover scrolls back to
  their header and hides the slim bars until that scroll settles (`settling`), so no stale bar flashes. Discover shows one person at a
  time as the whole page (no frame or side rail), with a strip above it (queue size, Up next
  faces, Waiting on you) and Pass / Skip / Save / Show interest in a bar pinned to the bottom, plus
  a Saved for later sub-tab: drag left or press ← to skip for this visit, Save moves a profile
  to Saved for later, and Pass / Show interest persist on the server via Reactions 4 and 5. Icons come from `lucide-vue-next`. All motion respects
  `prefers-reduced-motion`. `src/api/errors.ts` maps each endpoint's HTTP error category to a
  sentence. There is no router dependency; lists refresh by polling.
- `scripts/seed.ts`: seeds 25 fictional students (8 founders, 13 builders, 4 both) through the
  public API, so recommendations, portraits and introductions come from the real reactions.
  Usernames are first name plus last initial (`lena_o`); skills and interests use catalogue
  names, hours use range values, and founders get needed skills and pitch details; no photos
  and no links (deck links included). Targets
  `SEED_URL` (default `http://localhost:8080`, or the deployed URL); every account gets
  `SEED_PASSWORD`. Re-running signs in and updates instead of duplicating, and it waits out the
  rate limit (one 60 s pause for a full run).
- `.sync-engine/work/<slug>/`: sync-engine skill work items (brief, prompts, run records).

## Status (as of 2026-12-02)

Implemented: MutualMatching, Notifying, Authenticating, Sessioning, ProfileSetting,
Recommending, Chatting, Portraying, Picturing, Introducing. Endpoints:

- `/accounts/register`, `/accounts/sign-in`, `/accounts/sign-out`
- `/matching/show-interest`, `/matching/pass`, `/matching/unmatch`,
  `/matching/interested-in-you`, `/matching/matches`
- `/notifications/list`, `/notifications/unread`, `/notifications/mark-read`,
  `/notifications/dismiss`
- `/profiles/create`, `/profiles/update`, `/profiles/set-pitch`, `/profiles/set-needed-skills`
  (founders only), `/profiles/set-role`, `/profiles/publish`, `/profiles/hide`,
  `/profiles/mine`, `/profiles/view` (another person's visible profile, or a matched person's
  hidden profile, with the location name but never coordinates; unmatched hidden and missing
  both answer `NO_PROFILE`)
- `/recommendations/set-preferences`, `/recommendations/preferences`, `/recommendations/feed`,
  `/recommendations/see-later`, `/recommendations/return-to-feed`, `/recommendations/saved`
- `/chats/list`, `/chats/messages`, `/chats/send`
- `/avatars/set`, `/avatars/get` (figure and, when uploaded, the profile photo as `image`)
- `/photos/set-profile`, `/photos/remove-profile`, `/photos/profile`, `/photos/add`,
  `/photos/remove`, `/photos/my-gallery`, `/photos/gallery` (others' while visible or
  matched), `/photos/add-slide` (founders only), `/photos/remove-slide`,
  `/photos/my-slides`, `/photos/slides` (same visibility rule as the gallery)
- `/about/set`, `/about/set-pitch` (founders only), `/about/mine`, `/about/view` (others'
  while visible or matched)

Names: other people only ever receive `shortName(name)` ("Lena O.", `src/concepts/names.ts`)
through ProfileSetting `_getProfile`'s `displayName`; only `/profiles/mine` has the full name.
Photos and interest notes are not moderated (nobody reviews them).

Reactions 1, 2, and 3 (create/update/deactivate recommendations) are internal reactions in the
`Refreshing` groups of `src/compositions/Profiles.ts` and `Recommendations.ts`; triggering
endpoints answer after the flow settles (`.afterFlowSettles()`), because an endpoint-owned
fan-out never answers when the candidate read is empty. Changing role (`setRole`, at
`/profiles/set-role`: any of FOUNDER, BUILDER, BOTH, in any direction, reversible; a published
profile becoming a founder without a kept pitch must supply one in the same step) triggers the
same refresh, and so does setting needed skills. A role change also deactivates, in both
directions, recommendations with people it makes incompatible (`_incompatibleCandidates`, two
builders), like hiding does. Becoming a BUILDER keeps the pitch and needed skills stored but
hidden: queries answer no pitch and empty needed skills for builders, so choosing a founder role
again brings them back. Pitch details (Introducing) and slides (Picturing) stay stored too; the
frontend shows them only for founders. `RolePicker.vue` (Founder and Builder toggle buttons; both selected
means BOTH, one always stays selected) is used at sign-up and on the Profile "Role" subpage
(`ProfileRole.vue`). The score is a weighted
sum (`WEIGHTS` in `src/concepts/Recommending.ts`: skills 0.45, interests 0.20, availability
0.15, proximity 0.10, university 0.10); skills compare each side's needed and preferred skills
with the other's skills through `SKILLS.coverage` (related skills in the same catalogue group
earn half credit). Profiles carry an
`availability` (hours/week) field. Roles are *compatible* unless both are BUILDER: founders also meet other
founders (co-founders), BOTH meets everyone (`compatible` in `src/concepts/ProfileSetting.ts`).
Startup backfills missing founder recommendations from saved profiles and decisions, and
recomputes every saved score from the saved profiles, so a scoring change applies to old pairs too. Work item:
`.sync-engine/work/recommending/`.

Chatting reactions live in `Reacting` in `src/compositions/Chatting.ts`: Reaction 7 opens a
conversation when `showInterest` creates a match, Reaction 9 notifies the other participant
of a new message, and the Chatting half of Reaction 10 closes the conversation on unmatch.
The Recommending half of Reaction 10 is `Unmatching` in `src/compositions/Recommendations.ts`:
one reaction per direction marks an existing, not-yet-PASSED recommendation PASSED. Reactions 4
and 5 live in `Matching` in `src/compositions/Recommendations.ts`, marking a viewer's
recommendation `INTERESTED` on `showInterest` and `PASSED` on `pass` (which also accepts
passing directly on recommended candidates). Show Interest, Pass, and Unmatch answer
`.afterFlowSettles()` so those reactions have run.

All endpoints take POST JSON. Every endpoint except register and sign-in takes `session`;
the acting user always comes from the session, never from the request body.

Show Interest is guarded (`design/compositions/Matching.md`): the other person must be in
ProfileSetting `_visibleCandidates` for the session user, or already have an INTERESTED decision
toward them while ProfileSetting `_incompatibleCandidates` (hidden profiles included) doesn't name
them: a role change since the interest must not let two builders match. Interested in You leaves
those people out too, until a role changes back. The guard is read at the first stage (Sessioning `_active` names the user), because
a stage triggered by an action whose only read binds `other` is never correlated with the
request: `other` would be rebound to any candidate. `ShowInterestUnavailable`, a second reaction
on the same path, answers `NO_PROFILE` otherwise. Startup also closes AVAILABLE/SEE_LATER
recommendations the viewer already decided on (`decided` in `RecommendingConcept`).
`Recommending.startNewSession` is deliberately unlinked: Saved for later persists across visits.

Sessioning reads and updates individual sessions directly in the shared MongoDB document.
Each session is keyed by a SHA-256 digest of the token. They last seven days from last use: `current` renews the
expiry once at least an hour of it has been used, so a busy session is saved about once an hour.

Not implemented: hiding the profile photo of an unpublished profile (`/photos/profile`, `/avatars/get`).

## Conventions and decisions

- **Persistence.** Chatting and Picturing store their rows in MongoDB themselves
  (`src/concepts/Chatting.ts`, `src/concepts/Picturing.ts`; images never go in a snapshot).
  Authenticating, ProfileSetting, MutualMatching, Notifying, Recommending, Portraying and Introducing keep their logic
  in memory and take an optional `persistence` (`src/persistence.ts`): after each change they
  save a snapshot of their whole state to one document in the `state` collection, and
  `openStores()` in `src/assembly.ts` loads it at startup (`src/main.ts` also flushes on
  SIGTERM). Without it (unit tests) they stay in memory. Writes are queued, so a crash can lose the
  last moments; fine at this scale, not for a large user base. Session changes reach MongoDB before the request completes.

- **Change design before code.** New behavior goes into `design/` first, then
  `bunx --no-install sync-engine check-design design/concepts/*.md design/types.md design/compositions/*.md`,
  then implementation. `bun run check` enforces that code matches the contracts (action and
  query names, row shapes, refusal codes, endpoint paths, links).
- **Concepts are independent.** A concept never imports or queries another concept; only
  compositions combine them. Concept classes take one named input object per action, keep
  helpers `#private`, and have a zero-argument constructor (`Class.length === 0`).
- **Time is an input.** Concepts never read the clock; compositions bind `now(time)` once per
  flow and pass it in.
- **Hosts don't route endpoints.** Never match endpoint paths or call concepts from host
  code; the HTTP package handler and `appHttpPolicy` (including `basePath: "/api"`) own
  routing, body limits and error mapping. The host only separates `/api/*` from `/health`
  and the static frontend.
- **Deployment** is on mit-sdg.dev (guide: https://61040.github.io/fa26/resources/deploying-apps/):
  runtime Bun, package directories `.` and `frontend`, build script `build`, start script
  `start`, health check `/health`, MongoDB variable renamed to `MONGODB_URL`. The platform sets
  PORT and HOST and ignores compose.yaml and .env. Keep `packageManager` equal to the local
  `bun --version` (bun.lock format) and commit both lockfiles.
- **HTTP error categories are fixed** (`INVALID_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`,
  `NOT_FOUND`, `CONFLICT`). Map every new refusal code in `appHttpPolicy`, or it surfaces
  as an internal error. Exact codes exist only on the generated core wire (`AppWire`).
- **Framework pinned at 1.1.0** (`@mit-sdg/sync-engine`, `-http`, `-analysis`, `-catalog`)
  although the skill is 1.2.0; the team chose not to upgrade yet.
- **Vendored catalog code is application-owned and modified**: the verifier caps concurrent
  Argon2id hashing at 4, and the Sessioning store sweeps expired sessions on `start`.
  Don't overwrite these files from the catalog without keeping those changes.
- **Notifications name who caused them** (`actor`) and can carry a `preview`: a chat message
  notification previews the text (`messagePreview` computation: whitespace collapsed, first
  120 characters), which reverses the earlier "never includes the message text" decision.
  Show Interest takes an optional `note` (at most 200 characters after trimming, stored on the
  INTERESTED decision, cleared when it becomes PASSED; `INTEREST_NOTE_TOO_LONG` is
  INVALID_REQUEST). The interest notification, and the other person's match notification when
  interest matches at once, preview it the same way; `/matching/interested-in-you` rows carry
  the full `note`. Messaging stays match-only. Discover offers the note from an "Add a note" tab
  on its action bar, not for someone already interested in you.
  `NotificationBell.vue` turns the stored message plus the actor's display name into
  "Lena O. sent you a message" and shows a pop-up preview card for 6 s when a new UNREAD
  notification arrives between polls (never for ones already there on page load).
- **Interest and match notifications are best-effort**: if a notify fails after
  `showInterest` succeeds, the decision or match stays and nothing recreates the
  notification. The Interested in You and Matches lists are the source of truth.
- **Composition binding bags:** every property read on a reaction/endpoint bag declares a
  fresh logic variable, so read each name once (destructure, or use `take` in
  `src/compositions/Profiles.ts`); reading the same name twice fails assembly with
  "opened and never used". Optional query-row fields need `whether(...)` to match when absent.
- Whitespace-only text counts as empty (team convention); usernames are the account
  identity, so they appear in links (`/profile/<user>`) and lists.
- The host allows 120 requests per minute per client address (429 after that), keyed on the
  first `X-Forwarded-For` entry when present (`clientAddress` in `src/main.ts`), since the
  platform proxies every request. Request
  bodies are capped at 512 KiB (`appHttpPolicy`), because photo uploads need it; the package
  has only one global limit, and it answers an oversized body with 400 INVALID_REQUEST.

## Sync-engine skill workflow

Larger changes run through the `sync-engine` skill (`.claude/skills/sync-engine/`) as work
items under `.sync-engine/work/<slug>/`: brief → contract designer → independent critic →
concept worker → application worker → `sync-engine-skill work finish <slug>`.

- Finalize each run (`launch complete ... --status completed|blocked`) before preparing
  the next.
- Don't create or edit project files while a run is prepared: completion compares every
  changed path against that run's write grant.
- Record product and process decisions under "Active decisions" in the work item's
  `brief.md`.
