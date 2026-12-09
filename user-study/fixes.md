# Fixes

What we changed in response to the [summary of issues](summary-of-issues.md) from our user study, one issue at a time.

| Issue | Severity | Status |
| --- | --- | --- |
| [The Both role at sign-up](#the-both-role-at-sign-up) | Major | Fixed: the role is now reversible. Still open: Both's many fields at sign-up (see [Signup overload](summary-of-issues.md#signup-overload)) and how preferences apply to Both |
| [No confirmation before becoming a founder](#no-confirmation-before-becoming-a-founder) | Moderate | Proposed: close it, since the change is now reversible (to be decided) |
| [Publish button looks like an error](#publishing-and-visibility) | Moderate | Fixed |
| [Publishing and visibility are hard to find](#publishing-and-visibility) (part of [No settings page](summary-of-issues.md#no-settings-page)) | Moderate | Fixed for visibility; a full Settings tab is still open |
| [Bug: scrolling](#bug-scrolling) | Major | Fixed |
| [Unclear sign-up and profile fields](#unclear-sign-up-and-profile-fields) | Moderate | Fixed |
| [Messaging before a match](#messaging-before-a-match) | Minor | Added: a short note with Show interest |

## The Both role at sign-up

**Level:** Conceptual · **Severity:** Major · [Issue](summary-of-issues.md#the-both-role-at-sign-up)

### The problem

The third participant signed up as Both, found it confusing, and then wanted to switch away from it. They couldn't: the only role change MatchUP allowed was founder or builder → Both, and it was permanent. The first participant had the opposite worry: adding the founder role was almost too easy for something that could never be undone.

### What we decided

The study summary suggested removing Both from sign-up and making it a deliberate, confirmed upgrade later. We went further and removed the cause instead: **a role is now a choice you can change at any time.** You can be a Founder, a Builder, or Both, and switch in any direction as often as you like, from Profile → Role. Picking the wrong role at sign-up is no longer a mistake you're stuck with, so Both stays on the sign-up page, and the page now says the choice can be changed later.

### How it works

- **Choosing a role is two clear buttons, Founder and Builder,** at sign-up and on the Role page. Each is a toggle with a check box: select one, or select both to be Both. Each role has its own color, Founder in flame orange and Builder in cobalt blue. A selected button gets a pale wash of its color, a colored outline, a solid colored icon badge and a colored tick, so it's obvious what you've chosen without relying on color alone. One of the two always stays selected. With both selected, a small two-color mark appears next to the line under them. Text stays dark, and every color meets WCAG AA (text 4.5:1, outlines and icons 3:1). The three cards (Builder, Founder, Both) are gone, so "Both" is no longer a separate, mysterious option; it simply means you picked both. Under the buttons, one line says what the selection means. Sign-up adds that you can change it any time; it used to say you could never switch back.
- **Profile → Role** is always in the menu now. Before, it disappeared for Both, so people who chose Both had no way out. It shows the two buttons with your current role selected. Changing the selection shows one sentence about what will change (for example, "You'll stop seeing other builders in Discover") and a **Switch to …** button. There's no "can't be undone" warning, because now it can be.
- **Becoming a founder (Founder or Both)** from Builder: a published profile must have a startup pitch so it stays complete. If you've never written one, a pitch box appears and you fill it in the same step. A hidden profile can switch without one; Publish asks for it later, as it already did for new founders.
- **Becoming a builder** keeps your startup pitch, needed skills, pitch details and slides, but hides them: others don't see them and matching doesn't use them. If you switch back to Founder or Both, they come back and you don't have to retype your pitch.
- **Discover follows the new role straight away.** Pairs your new role allows are added or rescored. Pairs it no longer allows (two builders) leave both people's feeds and Saved for later lists. If you switch back, those pairs return in the same place: feed, Saved for later, or passed.
- Matches and conversations you already have are not affected by a role change.

### Still open

- **Too many fields for Both at sign-up.** This change doesn't reduce them; that is [Signup overload](summary-of-issues.md#signup-overload).
- **How "What I'm looking for" and matching preferences apply to someone who is Both**, which confused the facilitator. They are still one set for the whole profile.

### What changed in the code

- **Design** (`design/concepts/ProfileSetting.md`, `design/compositions/Profiles.md`): `becomeBoth` became `setRole(user, role, pitch)`, at endpoint `/profiles/set-role`. The rules now allow any role change, and a builder's pitch and needed skills are kept but hidden. A new query, `_incompatibleCandidates`, lists the visible people a role cannot be matched with. The refusal `ALREADY_BOTH` is gone, because choosing the role you already have now just succeeds. There's a new refusal, `INVALID_ROLE`.
- **Backend:**
  - `src/concepts/ProfileSetting.ts`: `setRole`, `_incompatibleCandidates`, and builders' pitch and needed skills hidden in every query.
  - `src/compositions/Profiles.ts`: the `/profiles/set-role` endpoint, a refresh after a role change, and two reactions that deactivate pairs the new role no longer allows, in both directions.
  - `src/concepts.ts` and `src/assembly.ts`: refusal mappings. The startup rescoring also ignores a builder's hidden needed skills.
- **Frontend:**
  - `RolePicker.vue` (new): the Founder and Builder toggle buttons (both selected means Both), shared by sign-up and the Role subpage.
  - `ProfileRole.vue`: rewritten as a free choice.
  - `sections.ts`: Role is always in the menu.
  - `ProfileForm.vue`: the new hint.
  - `api/errors.ts`: the error messages.
- **Tests:**
  - New unit tests for `setRole`.
  - Integration tests:
    - A published builder needs a pitch to become Both.
    - Going from Both back to Builder removes builder pairs from the feed and from Saved for later, and switching to Both again restores them.
    - A founder can switch to builder and back and keep their pitch.
  - All 358 tests pass.
- **Docs:** `CLAUDE.md` and `documentation/concept-design.md`.

### Known limits

- A builder's kept pitch details (Introducing) and pitch slides (Picturing) are still returned by `/about/view` and `/photos/slides`. The app only shows them for founders, but the API still serves them.
- If two people showed interest in each other while one of them was a founder, and both are builders now, the "already interested" rule still lets the second person show interest and create a match. We left this alone: they already chose each other.

## No confirmation before becoming a founder

**Level:** Conceptual · **Severity:** Moderate · [Issue](summary-of-issues.md#no-confirmation-before-becoming-a-founder)

The first participant expected a confirmation because becoming Both was permanent. **Proposal (not decided yet):** close this issue without a separate confirmation dialog. A role change can now be undone in one click, and the Role page already asks before saving: you pick a card, it tells you what the change will do, and you press **Switch to …** to save.

## Publishing and visibility

**Issues:** [Publish button looks like an error](summary-of-issues.md#publish-button-looks-like-an-error) (Linguistic, Moderate), the publish note under [Unclear Button Text](summary-of-issues.md#unclear-button-text), and the visibility part of [No settings page](summary-of-issues.md#no-settings-page) (Conceptual, Moderate).

### The problems

- **A busy button looked like a failed one.** After pressing **Publish**, the button faded and the pointer turned into a "not allowed" sign while the request ran, so the third participant thought publishing had failed. Every button in the app did the same, because one style gave all disabled buttons the faded look and the not-allowed cursor, and the app disables a button while it waits.
- **Visibility was hard to find and named in an unfamiliar way.** The first participant looked for who can see her under privacy settings. The third found **Unpublish profile** only on the Overview and nowhere else. "Publish" and "unpublish" didn't match how people think about who can see them.

### What we changed

- **A clear "working" state for buttons.** A button waiting on the server stays solid black, shows a small spinner and a verb ("Publishing…", "Hiding…", "Saving…"), and the pointer becomes the progress cursor. Only a button that really can't be pressed, such as Publish while required details are missing, still fades and shows the not-allowed cursor. This is one shared style (`aria-busy` in `components.css`), and every button that waits on the server now uses it: Publish, Hide and Switch role; every Save on the Profile tab (basics, skills, interests, about you, pitch details, one-liner, needed skills, preferences, avatar); Upload, Remove photo and Add to gallery or slides; Pass, Save, Return to queue and Show interest on Discover; Pass, Show interest back and Unmatch on Matches; the Send arrow on Messages; Sign in and Create account; and Search and Locate in the map picker. Where several buttons wait together, such as Discover's action bar, only the one you pressed spins and the others fade until it's done. With reduced motion, the spinner doesn't spin.
- **A Visibility page in the Profile menu**, second from the top, right under Overview. It says in one line whether you're **Visible in Discover**, **Hidden**, or a **Draft, not visible yet**. It also says what that means for Discover and that your matches can always see your profile and keep chatting. There is one button: **Publish profile** or **Hide my profile**. If something is missing, it shows the same "Add …" shortcuts as the Overview.
- **Visibility is reachable from every Profile page.** The status chip under the menu now reads Visible, Hidden or Draft, and clicking it opens the Visibility page. On phones, where the Overview list is the menu, Visibility is in that list.
- **Plainer words.** **Unpublish profile** is now **Hide my profile**. The Overview's status chip says **Visible in Discover** instead of "Published". "Publish profile" stays, because it's the familiar word for making a draft public. The text around it now explains it in visibility terms.
- Publish and Hide share one piece of logic (`useVisibility`), so the Overview and the Visibility page always behave the same way.

### Files

- `frontend/src/styles/components.css`: the busy button style.
- `frontend/src/state/visibility.ts` (new): shared Publish and Hide.
- `frontend/src/views/profile/ProfileVisibility.vue` (new): the Visibility page.
- `frontend/src/views/profile/sections.ts`: the Visibility menu item.
- `ProfileOverview.vue`, `ProfileView.vue` (clickable status chip), `DiscoverView.vue`: busy states and wording.
- Busy states on the other buttons: `ProfileForm.vue`, `AboutForm.vue`, `PitchDetailsForm.vue`, `ProfilePitch.vue`, `PreferencesForm.vue`, `AvatarPicker.vue`, `ProfilePicture.vue`, `GalleryEditor.vue`, `PitchSlidesEditor.vue`, `MatchesView.vue`, `MessagesView.vue` (its round Send button has its own copy of the spinner), `AuthScreen.vue`, `LocationMapModal.vue`.

### Checked

- In the browser, on a throwaway database with the 35 sample people: Publish and Hide from the Visibility page, the Overview text and chip, and the menu chip opening Visibility.
- The busy and disabled button styles side by side.
- Publish took about 0.7 s and Hide about 50 ms.
- Pressing Save on Discover, Return to queue on Saved for later, and Save on Basics, About you and Matching preferences (a test account on the local database): the pressed button turns busy with its verb, stays solid with the progress cursor, and the buttons beside it fade until it's done. The upload button's look was checked with the busy state set by hand.
- Type checks pass. The backend didn't change.

### Still open

- **A full Settings tab** for account controls, as [No settings page](summary-of-issues.md#no-settings-page) suggests. Visibility is now easy to find under Profile, but there's no separate Settings tab yet.

## Bug: scrolling

**Problem** ([summary](summary-of-issues.md#bug-scrolling)): On Discover, the header that pins to the top of a profile sometimes glitched while scrolling.

**Cause.** Ordinary scrolling was fine at desktop and phone widths. The glitch came when the next person appeared while you were scrolled down, after Pass, Skip, Save or Show interest. Discover then scrolls the page back up to the new profile, and three things went wrong during that scroll:

1. The old profile's slim bar (name, fit, progress line) stayed pinned at the top while its card flew away, over the new profile.
2. The new profile measured the page while it was still scrolled down. It decided its name was out of view and faded its slim bar in partway down the screen. Its deal-in animation pushed the bar about 20 px too low.
3. When the page reached the top, the bar faded out again over the name.

So the bar flashed in, sat in the wrong place, and disappeared.

### What changed

- The leaving card's slim bar is hidden as soon as the card starts to fly off.
- While the page scrolls back up to the next person, their slim bar waits. It's released once scrolling has been quiet for 150 ms (at most 1.5 s), and then it shows only if the name really is out of view. Scrolling down afterwards brings the bar in as before.

### Files

- `frontend/src/views/DiscoverView.vue`: `settling` state and `holdBarUntilScrollSettles()`, plus two style rules.

### Checked

- In the browser on the local dev server, at 375 px (phone) and desktop widths: scrolling a profile slowly from the top. The bar pins under the top bar and fades in once the name is gone, as before.
- Skip from 900 px down. Before the fix, both bars were visible at once and the new one was 18–20 px low, then faded out at the top. After the fix, no bar shows during the change or the scroll back, and none at the top afterwards. Skip only changes the queue for this visit, so no data changed.
- Type checks pass.

## Unclear sign-up and profile fields

**Problem** ([summary](summary-of-issues.md#unclear-sign-up-and-profile-fields)): The third participant typed their email as the username. The one combined error ("Use a username of 3 to 32 … and a password of 8 to 128 characters") made them think their password was the problem. Later they typed a location into University.

### What changed

**Sign-up** (`AuthScreen.vue`):
- The Username field says what it is: the hint reads "Not your email. A short name others will see", the placeholder shows `e.g. lena_o`, and the line above reads "Pick a username and a password. No email needed."
- Each problem shows under its own field, in red, linked to the field for screen readers (`aria-describedby`, `aria-invalid`). The browser checks the same rules as the server, so the message can name the field:
  - An @ shows at once: "That looks like an email. Your username is a short name others see, like lena_o, without @ or dots."
  - Wrong characters name what to remove: "Remove spaces, “!”."
  - Too short or too long, for either field, says so for that field only.
  - These show after you leave a field or press Create account (the @ shows as you type). Create account then moves focus to the first field with a problem, without calling the server.
- "That username is already taken" now shows under Username, which gets focus, instead of at the bottom.
- When signing in, an @ in the username says "Sign in with your username, not your email."
- `useSession().register` and `signIn` return the refusal's category with the sentence (`Refusal`), so the form can tell a taken username from other errors.

**University** (`ProfileForm.vue`, `state/places.ts`):
- The field suggests schools from a list (`UNIVERSITIES`: the seven with a campus, then Babson, Berklee, Brandeis, Emerson, Olin and UMass Boston). Any other school can still be typed. It has the placeholder "e.g. MIT or Boston University" and the hint "Your school. Pick it from the list or type it. Where you work from comes further down."
- If the text is a town or neighborhood (`looksLikePlace`: Cambridge, "Boston, MA", Kendall Square and so on), a note says it looks like a place and points to "Where you'll usually work from". Known schools win over towns with the same name, such as Wellesley. It's a note, not a block, so saving still works.
- Picking a school with a campus still fills in Location, as before.

The backend rules didn't change.

### Checked

- On a throwaway database with temporary servers:
  - The email message appears as you type.
  - A 5-character password shows "Use at least 8 characters." only after Create account is pressed, and focus moves to the password.
  - Bad characters are named.
  - A taken username shows under Username, and the message clears when you edit it.
  - The sign-in email message appears.
  - University offers the 13 schools. "Cambridge, MA" and "Kendall Square" show the note, and "Boston University" clears it and sets Location to BU campus.
- `looksLikePlace` checked against 13 inputs, including Wellesley and "Emma College".
- Type checks pass. The temporary servers and database were removed.

## Messaging before a match

**Problem** ([summary](summary-of-issues.md#messaging-before-a-match)): The third participant wanted to "cold pitch", sending a message to someone before that person is interested back. Conversations open only after a mutual match, on purpose, so nobody gets unwanted messages.

**Decision.** Instead of open messaging, Show interest can carry **one short note**, up to 200 characters. The other person sees it with the interest notification and in their Interested in You list. Messaging itself stays match-only. There's no reply box, and a person can send only one note, because Show interest succeeds only once per pair.

### What changed

**Design and backend** (design first, then code):
- `MutualMatching`: a Decision has a `note`, trimmed, at most 200 characters, and empty when PASSED. Whitespace-only counts as empty.
  - `showInterest (from, to, note)` refuses a longer note with `INTEREST_NOTE_TOO_LONG`, mapped to 400 INVALID_REQUEST, and records nothing.
  - Unmatching clears both notes.
  - `_getInterestedInYou` answers `(from, note)`.
  - Decisions saved before notes existed load with an empty note.
- `/matching/show-interest` takes an optional `note` (default empty).
  - The interest notification's preview is the note, shortened by the existing `messagePreview` (whitespace collapsed, 120 characters).
  - If the interest makes a match at once, the other person's "It's a match!" notification carries the note instead.
- `/matching/interested-in-you` rows now carry `note`.

**Frontend:**
- Discover: an **Add a note** tab sits on the top edge of the action bar. It opens a small box in the bar, with a character count and a ✕ to remove the note. Show interest then sends the note with the interest.
  - The tab isn't offered for someone who already showed interest in you, because answering makes a match and you can message them right away.
  - The note resets when the next person comes up, and stays if sending fails.
- Matches: each Interested in You row shows the note under the person, in their own words.
- The notification bell already shows previews, so "Rina A. is interested in you" now shows the note.

**Also fixed while here:** the Discover action bar overflowed the window at some widths. "Show interest" stuck out by 56 px at 320 px and 23 px at 640 px. The main button can now shrink, and Pass, Skip and Save show only their icons up to 720 px. Messages that end with a short name no longer show a doubled period ("Passed on Bo B.."). A shared `sentence()` helper in `frontend/src/state/format.ts` adds the period only when needed, in the Discover and Matches messages.

### Files

- Design: `design/concepts/MutualMatching.md`, `design/compositions/Matching.md`, `documentation/concept-design.md`; `generated/` regenerated.
- Backend: `src/concepts/MutualMatching.ts`, `src/compositions/Matching.ts`, `src/concepts.ts`, `src/assembly.ts`.
- Tests: 6 new concept tests (`MutualMatching.test.ts`) and 4 new endpoint tests (`integration.test.ts`); existing tests updated for the new field.
- Frontend: `DiscoverView.vue`, `MatchesView.vue`, `api/errors.ts`.

### Checked

- `bun run check` passes. `bun test`: 368 pass, 0 fail (10 new).
- In the browser, on temporary servers with a throwaway database:
  - Rina added a note to her interest in Bo, and the toast confirmed it.
  - Bo's Interested in You row and his notification both showed the note.
  - The note box reset for the next person.
  - Bo had no note tab for Rina, who was already interested in him.
  - Hitting the rate limit kept the typed note.
- The action bar layout checked in fixed-width frames at 320, 360, 375, 414, 600, 640, 721, 760 and 1200 px, with and without the note box: no overflow and no clipped buttons.

### Not done

- The note can only be added from Discover's bar. Show interest from Saved for later and from a profile opened in a sheet sends no note. Return to queue brings someone back to the bar.
- When a note leads to a match, the note doesn't become the first chat message.
- Notes aren't moderated, like photos (see [Content moderation and reporting](summary-of-issues.md#content-moderation-and-reporting)).

## Code review fixes

A review of all the uncommitted changes above found seven problems, all fixed:

- **Two builders could match after a role change.** If a founder showed interest in a builder and then switched to Builder, the builder could still answer from Interested in You, creating a match and a chat between two builders.
  - Answering pending interest now also requires the roles to fit (ProfileSetting `_incompatibleCandidates`, which now covers hidden profiles too). It's refused with NOT_FOUND, like a missing profile.
  - Interested in You leaves such people out. They come back, note and all, if a role changes back.
- **A note that isn't text broke Show interest halfway.** A `note` of `null` was saved, then the notification preview crashed with a 500, and a retry was refused. The preview now treats anything that isn't text as no note.
- **A note being typed could vanish.** It was erased whenever the top card changed, including after a background refresh reordered the queue. Unsent notes are now kept per person and come back with them. They're dropped once you decide on that person or press ✕.
- **A note whose box had disappeared could still be sent.** This happened if the person became interested in you while you were writing. Such a note is no longer sent.
- **A username of only spaces** skipped the per-field checks and brought back the combined error from the study. It now shows "Enter a username. Spaces alone don't count." under the field.
- **The slim-bar hold could end too early** on a slow phone, before the smooth scroll started. It now waits for the browser's `scrollend` event where available, and otherwise starts its 150 ms quiet timer only after the first scroll event. The 1.5 s cap stays.
- **The note's ✕ and "Add a note" tab** now answer taps across the full 44 px `--hit` area.

Checked: `bun run check` passes and `bun test` passes 371 tests, with 3 new ones: answering after a role change (hidden profiles included, plus switching back), a `null` note, and the widened query. In the browser, on temporary servers with a throwaway database: a note typed for Bo came back after skipping to Cleo and back, was sent with the interest (Bo's Interested in You row carried it), and Cleo's card started without one. The ✕'s larger tap area stops about 6 px above the text box, so a tap in the text never removes the note. The blank-username and scroll-hold changes are type-checked only.

