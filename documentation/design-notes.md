# Design Study

We explored different typography and color options for our app. We want the design to look **professional but also visually interesting**. Since our app is about connecting people who might end up building a startup together, we want it to feel trustworthy and serious, but not boring. We also want profiles and startup pitches to be easy to read and engaging enough that users would want to explore them.

![Typography study](typography.png)

![Color study](colors.png)

# Design Decisions

As a group, we discussed several design decisions about how our app should work and how to divide it into concepts.

**ProfileSetting vs. PreferenceChoosing**

One of our first discussions was whether choosing preferences should be a separate concept from ProfileSetting. We initially kept them together because users enter both during setup. In the updated design, ProfileSetting holds the information people share about themselves, while Recommending holds the preferences used to rank other people. Users can still enter both during the same setup process. This keeps preferences with the behavior that uses them without adding a separate PreferenceChoosing concept.

**Founder vs. Builder**

We also discussed whether users should be able to register as both founders and people looking to join a startup. We first decided that users should choose only one role: either a founder looking for teammates or someone looking to join a startup as an employee or co-founder. During the alpha we added a third role, **BOTH**, for people who have an idea and would also join someone else's. Founders also meet other founders as potential co-founders; only two builders never meet, because neither brings a startup (see the Beta Update).

**Tinder-like vs. Hinge-like Matching**

Another important discussion was what type of matching system we wanted. We considered two options. The first was a Tinder-like system where both users independently swipe on each other, and a match only happens if both express interest. The second was a Hinge-like system where, if someone expresses interest in another person, that person gets notified and can decide whether they want to match.

We decided to go with the **Hinge-like approach** because we feel that knowing someone is already interested in working with you is important when deciding whether they would be a good match for your startup. We also decided to call the action **Show Interest** instead of swiping right, since it better describes what users are actually doing.

Users will have a separate **Interested in You** section where they can see people who have already expressed interest in them.

**Pass vs. See Later**

We also discussed what should happen when someone doesn't want to show interest in a profile. Instead of only having Pass, we decided to add a **See Later** option. Sometimes someone might find an idea interesting but not be ready to make a decision. If they choose See Later, that person can appear in their recommendations again. If they choose Pass, the profile will not be recommended again.

**How Recommendations Should Work**

We decided that recommendations should consider shared interests, complementary skills, availability, university preferences, and physical proximity. We think all of these factors matter when choosing someone to work with.

We also wanted the app to connect students across different universities instead of limiting them to their own school's startup community. In the initial version, the five factors had equal weight; the beta weighs skills most (see the Beta Update). The concept design explains how each factor is calculated, including what happens when someone leaves a preference empty. University preferences come only from what the user selects; no school gets extra points because of its reputation. These preferences affect ranking without excluding people from other schools.

**Matching, Notifications, and Chatting**

We decided that users should only be able to chat after both people express interest and become a match. We separated Notifying and Chatting into their own concepts because they have different purposes. Notifying keeps users updated about new interest, matches, and messages, while Chatting allows matched users to communicate privately.

# Design Summary

Our concept design started with five main concepts: **ProfileSetting, Recommending, MutualMatching, Notifying, and Chatting**. The beta adds Portraying, Picturing and Introducing for richer profiles, and uses Authenticating and Sessioning from the course catalog.

ProfileSetting allows founders and students looking to join startups to create, update, publish, and hide their profiles. Recommending holds their matching preferences and uses the relevant profile information supplied through reactions to show people who are more likely to be compatible, instead of making users go through hundreds of startup listings.

When someone finds a person or startup idea interesting, they can use MutualMatching to express interest. The other person gets notified through Notifying and can decide whether to express interest back. If both people are interested, they become a match, and Chatting allows them to start a conversation.

Together, these concepts address our three bad situations. **Choice overload** is reduced by recommending relevant people instead of displaying hundreds of unrelated listings. **University silos** are addressed by allowing students from MIT, BU, Harvard, Tufts, and other nearby universities to discover each other. **Ideas getting buried** is addressed by prioritizing compatibility rather than simply showing startups in the order they were posted.

We also want to be careful about some ethical concerns. Since users share personal information such as their university, skills, and interests, we want them to have control over what is visible on their profiles. We also don't want the recommendation algorithm to unfairly favor students from certain universities or founders who are better at making visually appealing pitches. Our goal is to recommend people based on how well they might work together, not just how impressive their profiles look.

There are still a few things we need to figure out. We have a starting rule for compatibility scores, but we need to see how well it works for users, how to make sure new users get enough recommendations, and how to measure whether a match is actually successful. We also need to think more about how to prevent fake profiles and unwanted interactions.

Overall, our goal is to make finding startup teammates easier and more personal. Instead of scrolling through startup names or relying on existing connections, users should be able to discover people who share their interests and would genuinely want to work together.

# Alpha Update

## What changed since the concept design

- **Profiles gained `availability`** (hours per week), which the Recommending score uses, and a **BOTH** role for people who are founders and builders.
- **Chatting is built.** A match opens a conversation, a message notifies the other person, and unmatching closes the conversation but keeps the messages.
- **A Vue frontend now covers the main journey:** sign in, profile and preferences, Discover, Matches, Messages and notifications.
- **State is saved in MongoDB.** Chatting stores its rows directly. Accounts, sessions, profiles, matches, recommendations and notifications save a snapshot of their state after every change, so a redeploy signs nobody out.

## Decisions

- **Snapshot persistence instead of rewriting each concept for MongoDB.** The concepts keep their tested in-memory logic and take an optional `persistence`, so the concept tests did not change and a restart test covers the saving. The cost is that a hard crash can lose the last moments of changes, which is acceptable at this scale.
- **Endpoints that start a chain of reactions answer after the flow settles,** because an endpoint-owned fan-out never answers when the candidate list is empty.
- **The session token travels in the request body** and is kept in the browser's local storage. The acting user always comes from the session, never from the request.
- **Lists refresh by polling** (every 4 to 10 seconds) instead of pushing updates, which keeps the server simple and avoids page refreshes.
- **Whitespace-only text counts as empty,** and usernames are the visible identity in lists.

## Not built yet at the alpha (all built in the beta)

- **Viewing other people's profiles and pitches.** The feed shows a username and a match percentage only.
- **A guard on Show Interest.** The interface only offers published people, but the endpoint itself accepts any username, so a direct request can show interest in an account with no published profile. The design defers this guard (see `design/compositions/Matching.md`).
- **See Later, hiding and republishing a profile,** and the two reactions that mark a matched person as no longer recommended, so matched people still appear in each other's feed.

# Beta Update

Since the alpha we built everything the alpha left out and added three concepts. Each change below says what changed, why, and where it landed (pull requests in our GitHub repository).

## What changed since the alpha

- **People can see who they are deciding on** (#19, #21, #22). Discover, Matches and Messages show a full, scrolling profile: pitch, slides, gallery, favorites, introduction and "Why you match" reasons. *Why:* in our own alpha testing, a username and a percentage weren't enough to decide on. The reasons come only from public fields, so they never reveal anything the profile doesn't.
- **Three new concepts instead of a bigger ProfileSetting** (#20, #21).
  - **Portraying:** drawn professional figures in palette colors, never skin tones.
  - **Picturing:** profile photo, gallery, and founders' pitch slides.
  - **Introducing:** pronouns, languages, links, prompts, favorites, what I'm looking for, pitch details.

  *Why:* each has its own purpose and rules (image formats and sizes, prompt catalogue, link checks), and none affects matching. Keeping them apart kept ProfileSetting focused on what matching needs. Figures were a team decision so that the default avatar can't signal race.
- **Short display names** (#21). Other people see "Lena O.", never a full last name. *Why:* our ethical analysis worried about bias from names; only `/profiles/mine` returns the full name.
- **A skills-first score** (#21). Skills 0.45, interests 0.20, availability 0.15, proximity 0.10, university 0.10. Founders list the skills they *need*, and related skills from the same catalogue group earn half credit. *Why:* equal weights ranked people with shared hobbies above people who could actually build the startup. A searchable catalogue of about 300 skills and 90 interests (with aliases like "js") makes skills comparable.
- **Pass, Skip and Save for later** (#24, #26). The alpha's planned See Later became two actions:
  - **Save for later** keeps a person in a list across visits.
  - **Skip** moves them to the back of the queue for this visit only, without recording anything.
  - **Pass** stays permanent and is labelled as such.

  *Why:* people wanted to look around without committing, and a session-scoped list that silently emptied was confusing. As a result, `Recommending.startNewSession` stays in the concept but no reaction calls it.
- **Unpublish and republish** (#23). Unpublishing removes someone from every feed (Reaction 3) but keeps their matches and chats. *Why:* people who find a team should be able to step away without losing their conversations.
- **Map and place picker** (#21, #25). Searchable campus and neighborhood presets, plus an OpenStreetMap map. *Why:* typing coordinates was the most confusing part of the alpha form.
  - *Privacy:* the browser asks before using the current location; coordinates are rounded to three decimals; other people only ever see the place name; searches go to OpenStreetMap's Nominatim service only when the user submits a search.
- **Longer sessions and a softer first publish** (#26). Sessions last 16 hours, so a long working session doesn't sign people out. The first time someone publishes (in this browser), the app takes them straight to Discover; later republishing doesn't.
  - *Update (after the beta):* testers were still signed out at random. Sessions lived only in server memory, so every redeploy or restart ended them all, and the 16 hours ran out even mid-use. Sessions are now saved in MongoDB (as a digest of the token, never the token) and last seven days from last use, as in the course's reference apps.

## Fixes made for the beta (beta-finish branch)

- **Show Interest is guarded on the server.** The other person must have a published profile with a compatible role (two builders never meet). Answering someone who already showed interest is always allowed. Otherwise the endpoint answers "no profile", whether the account is unknown, unpublished or oneself.
  - *Challenge:* our first version read the candidate list in the same stage as the action. The framework then never tied the requested person to that read, so a request for a nonexistent user showed interest in *another* candidate. We caught this with a test that checks nobody else's state changes. The guard is now read at the first stage, where the request itself binds the person, and a second reaction on the same path answers the refusals. The integration tests cover unknown, unpublished, self, builder-to-builder, and answering after unpublishing.
- **Old decisions no longer reappear in Discover.** Recommendations saved before Reactions 4 and 5 existed were still marked available for people the viewer had already decided on. At startup, Recommending now closes those using MutualMatching's recorded decisions. A unit test covers it.
- **Rate limit per real client.** Behind the platform's proxy every request came from the proxy's address, so all users shared one budget of 120 requests a minute. The limiter now uses the first `X-Forwarded-For` address.
- **Errors you can recover from:**
  - A failed refresh in Matches or Messages keeps what is on screen.
  - Profile has a "Try again" button.
  - Discover no longer mistakes a temporary error for "you have no profile".
  - Back leaves Messages again.
  - Show interest only says "Sending…" for its own request.

## Testing

Automated: 347 concept, integration and host tests (see [`tests/README.md`](../tests/README.md) and [`tests/output.txt`](../tests/output.txt)). Manual: we walk the [user journey](user-journey.md) on the deployed app with two accounts before each submission.

## Agent-assisted work

The recommending and matching-notifying changes were done with the course's sync-engine skill. Their briefs, prompts and run records are in `.sync-engine/work/` and were reviewed before merging. The later beta features were written by hand or with an assistant, and reviewed in pull requests. The framework checks (`bun run check`) confirm that the code matches the design contracts.

## Known limitations

- A profile photo can still be read by username after its owner unpublishes. The gallery, slides, introduction and profile are already hidden.
- Skip lasts only for the current visit, and whether someone has published before is remembered per browser.
- No unread badges on the Matches and Messages tabs.
- The map itself can't be used from the keyboard; presets and search are the keyboard path.
