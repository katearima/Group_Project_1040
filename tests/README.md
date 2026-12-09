# Tests

Run `bun run db:up` (local MongoDB), then `bun test`. To re-save the summary to [`output.txt`](output.txt), run `bun run test:save`.

**Last run (Dec 9, final):** 371 pass, 0 fail, across 21 files. `bun run check` also passes: design contracts, generated files, and backend and frontend types.

The tests sit next to the code, in `src/`:

- **Concept tests** (`src/concepts/*.test.ts`): each concept's actions and queries, including every refusal.
  - Concepts: ProfileSetting, MutualMatching, Recommending (including the startup rescoring and decision cleanup), Notifying, Chatting, Portraying, Picturing and Introducing.
  - The vendored Sessioning store (`catalog/sessioning/`): expiry sweep, renewal while in use, and saving sessions without their tokens.
  - Shared helpers: display names (`names`), "why you match" reasons (`reasons`) and the skill catalogue (`skills`).
- **Integration tests:** HTTP requests through the real handler, each starting from a fresh database.
  - `src/integration.test.ts`: accounts, the Show Interest guard (unknown, unpublished, self, builder-to-builder, and answering after the other person unpublishes), matching, pass, unmatch, notifications.
  - `src/recommendations.integration.test.ts`: profiles, preferences, the feed, Save for later, unpublishing and republishing, and Reactions 1 to 5 and 10.
  - `src/chatting.integration.test.ts`: opening, using and closing conversations.
  - `src/photos-about.integration.test.ts` and `src/portraits.integration.test.ts`: photos, slides, introductions and figures, including who may see them.
  - `src/places.test.ts`: the location presets.
- **Host and persistence:**
  - `src/main.test.ts`: `/health`, static serving, the rate limit and its per-client key behind the proxy.
  - `src/persistence.test.ts`: a restart test that reassembles the app over the same database; people stay signed in, and a signed-out session stays ended.

**Manual check on the deployed app:** before each submission we walk the [user journey](../documentation/user-journey.md) at https://matchmaker.mit-sdg.dev/ with two accounts in two browsers. We check:
- profile creation and publishing;
- Discover's Skip, Save, Pass and Show interest;
- the live interest and match notifications;
- chat in both directions;
- unpublishing;
- unmatching.

**Limitations:**
- There are no automated frontend tests; the UI is covered by the manual walkthrough.
- Snapshots are queued writes, so a hard crash can lose the last changes.
- The test suite runs locally; on the deployed app it is only the manual walkthrough above.
- A profile photo is still readable by username after its owner unpublishes; no test claims otherwise.
- Authenticating has no unit tests of its own (it is vendored from the catalog); the integration tests exercise it.
