# Design notes

How MatchUP's design got where it is: the look, the big decisions, and what changed at the alpha and beta. Pull request numbers (#n) point to our GitHub history.

## Visual study

We wanted MatchUP to feel **trustworthy but not boring**: you're picking people to build a company with, so it should read as serious, yet profiles and pitches should be fun to browse.

![Typography study](typography.png)

![Color study](colors.png)

## Key decisions

- **Hinge, not Tinder.** When you show interest, the other person is told and can answer. Knowing someone already wants to work with you matters more here than in dating, so interest is visible, and the action is called **Show Interest**, not "swipe right". People who showed interest in you have their own *Interested in you* list.
- **Preferences live with recommendations.** What you share about yourself is ProfileSetting; what you're looking for is Recommending, the concept that uses it. You still fill both in during the same setup.
- **Roles: founder, builder, or both.** We started with one role each and added **BOTH** at the alpha for people with an idea who would also join someone else's. Founders meet founders (potential co-founders); only two builders never meet, since neither brings a startup.
- **Ranking across schools, fairly.** Recommendations weigh skills, interests, availability, university and distance. University only counts if *you* pick it, so no school gets points for its reputation, and nobody is excluded for being elsewhere.
- **Chat only after a match**, and Notifying separate from Chatting, since keeping people informed and talking privately are different purposes.

These choices target our three [bad situations](problem-framing/2-bad-situations.md): ranking beats **choice overload**, cross-school discovery breaks **university silos**, and ranking by fit rather than by posting date keeps **ideas from getting buried**.

## Alpha update

- **New:** `availability` (hours per week) in profiles and the score; the BOTH role; Chatting (a match opens a chat, unmatching closes it but keeps the messages); a Vue frontend for the whole main journey.
- **Snapshot persistence.** Concepts keep their tested in-memory logic and save a snapshot to MongoDB after every change, so concept tests didn't change and a restart test covers saving. Cost: a hard crash can lose the last instant of changes. At the alpha, sessions were *not* saved, which we fixed after the beta (below).
- **Polling, not push.** Lists refresh every 4 to 10 seconds, so the page never needs reloading and the server stays simple.
- **The acting user always comes from the session**, never from the request body.
- **Left for the beta:** viewing other people's profiles, a server-side guard on Show Interest, See Later, and hiding a profile.

## Beta update

Everything the alpha left out is built, plus three concepts.

- **You can see who you're deciding on** (#19, #21, #22). Discover, Matches and Messages show the full profile: pitch, slides, gallery, favorites and *why you match*. *Why:* in our own alpha testing, a username and a percentage weren't enough to decide on. Reasons use only public fields.
- **Three small concepts instead of one big profile** (#20, #21). **Portraying** (drawn figures), **Picturing** (photo, gallery, pitch slides) and **Introducing** (pronouns, languages, links, prompts, favorites, pitch details). Each has its own rules and none affects matching, so ProfileSetting stays about what matching needs.
- **Figures never use skin tones** (#20). After trying planet textures and emoji, we settled on line-art headshots in palette colors, so the default avatar can't signal race.
- **Short names** (#21). Others see "Lena O.", never a full last name, to reduce name-based bias.
- **Skills count most** (#21). Weights: skills 0.45, interests 0.20, availability 0.15, distance 0.10, university 0.10. Founders list skills they *need*; related skills earn half credit. *Why:* equal weights ranked shared hobbies above people who could actually build the thing. A catalogue of ~300 skills and ~90 interests makes them comparable.
- **See Later became Save and Skip** (#24, #26). *Save for later* keeps someone in a list across visits; *Skip* just sends them to the back of today's queue; *Pass* is permanent and says so. *Why:* people wanted to look around without committing. (So `Recommending.startNewSession` is no longer called.)
- **Unpublish and republish** (#23). Leave every feed but keep your matches and chats, for people who found their team.
- **Location picker** (#21, #25, #28, #30). Campus and neighborhood presets plus a map. The browser asks before using your location, coordinates are rounded, and others only ever see the place name.
- **First publish takes you to Discover** (#26), so a new profile leads straight into use.

### Fixes for the beta (#27)

- **Show Interest is guarded on the server.** The other person must have a published profile with a compatible role, unless they already showed interest in you. *Challenge:* our first version read the candidate list too late in the flow, so a request for a nonexistent user showed interest in *someone else*. A test that checks nobody else's state changes caught it; the guard now runs where the request itself names the person.
- **Old decisions stay gone.** People you had already passed or liked could reappear from feeds saved before that rule existed; startup now cleans them up.
- **A fair rate limit.** Behind the host's proxy everyone shared one budget; the limiter now keys on each client's real address.
- **Errors you can recover from:** failed refreshes keep what's on screen, Profile has *Try again*, Back leaves Messages, and *Sending…* only shows on the button you pressed.

### After the beta: random logouts (#31)

Testers were signed out at random. Sessions lived only in server memory, so every redeploy ended them all, and the 16-hour limit ran out mid-use. Sessions are now saved in MongoDB (as a hash of the token, never the token) and last **seven days from last use**, like the course's reference apps.

## Testing

371 automated concept, integration and restart tests (347 at the beta) ([what they cover](../tests/README.md), [latest run](../tests/output.txt)), plus a manual walk through the [user journey](user-journey.md) on the deployed app with two accounts before each submission.

## Agent-assisted work

Recommending and the matching notifications were built with the course's sync-engine skill; briefs and run records are in `.sync-engine/work/`. Later features were written by hand or with an assistant and reviewed in pull requests. `bun run check` confirms the code still matches the design contracts.

Known limitations are listed in the [README](../README.md#known-limitations).
