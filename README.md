# MatchUP

**Find the people you'd start something with.** Founders find builders who can ship their idea; builders find a startup worth joining. MatchUP ranks students across Boston-area schools by skills, interests, availability, university and distance. When both sides show interest, it's a match and a private chat opens.

6.1040 Software Design, Fall 2026 · Fidan Huseynova, Ketevan Peranidze, Silk Yu, Raleigh Berman

**[Live app](https://matchmaker.mit-sdg.dev/)** · **[Beta demo video](https://drive.google.com/file/d/11itISLY2OkPGN0i3q77AomKIMB17AIfo/view?usp=sharing)** · [Alpha walkthrough](https://drive.google.com/file/d/1eFvP2ZT7zpum7w1ZEejIvE3hk3y0zp-k/view?usp=sharing)

## What you can do

- **Build a profile** as a founder, builder or both: skills and interests from a searchable catalogue, hours per week, and a location from presets or a map. Then publish it.
- **Show who you are:** a drawn figure or photo, a gallery, prompts and favorites. Founders add a pitch with slides and the skills they need.
- **Discover** people one at a time, each with a match percentage and *why you match*. Show interest, **Save** for later, **Skip** for now, or **Pass** for good.
- **Match and chat:** answer the people interested in you; mutual interest opens a chat. Unmatch any time.
- **Stay in control:** unpublish to leave every feed while keeping your matches and chats.
- **Live updates:** interest, matches and messages arrive as notifications, with no page refreshes.

## Read more

| | |
| --- | --- |
| [User journey](documentation/user-journey.md) | Keti and Bumba, from sign-up to a team |
| [Concept design](documentation/concept-design.md) | The ten concepts and the reactions that connect them |
| [Design notes](documentation/design-notes.md) | Visual study, key decisions, and what changed at the alpha and beta |
| [Beta development plan](documentation/development-plan/beta-update.md) | Progress since the alpha, how plans changed, what's left |
| [User study](user-study/tasks.md) | Three sessions (a third was added to test messaging and unmatching): the task list, the [recordings and study reports](user-study/recordings.md), and the [summary of issues](user-study/summary-of-issues.md) we found |
| [Tests](tests/README.md) | What the tests cover, plus the [latest run](tests/output.txt) |
| [Documentation index](documentation/README.md) | Problem framing, earlier plans, and every concept and composition contract |

The framework-checked contracts are in [`design/`](design/), and the generated [API and reaction reference](generated/application.md) lists every endpoint. [`.sync-engine/work/`](.sync-engine/work/) keeps the run logs of our agent-assisted changes.

*Inspired by* Hinge (interest the other person sees and answers), Tinder (one person at a time), Linear and Notion (a calm, paper-like look), and the course's ConceptBox example (the Vue setup and typed API client).

## Run it locally

You need [Bun](https://bun.sh) 1.4.2 and Podman (for MongoDB).

```bash
bun install
(cd frontend && bun install)
cp .env.example .env     # local MongoDB connection
bun run db:up            # start MongoDB
bun run dev:backend      # API on http://localhost:8080/api
bun run dev:frontend     # app on http://localhost:5173 (second terminal)
```

## Test it

```bash
bun run db:up      # the tests need MongoDB
bun test           # concept, integration and restart tests
bun run check      # design contracts, generated files, backend and frontend types
bun run test:save  # re-save the summary to tests/output.txt
```

## Deploy

MatchUP runs on [mit-sdg.dev](https://mit-sdg.dev/apps), set up as in the [class guide](https://61040.github.io/fa26/resources/deploying-apps/): runtime Bun, package directories `.` and `frontend`, build script `build`, start script `start`, health check `/health`. Add MongoDB in the Settings tab and rename its variable to `MONGODB_URL`. The server answers the API under `/api` and serves the built frontend everywhere else. `bun run preview` runs it the same way on http://localhost:3000.

All state, sessions included, is saved in MongoDB, so a redeploy signs nobody out.

| Variable      | Meaning                              | Default                  |
| ------------- | ------------------------------------ | ------------------------ |
| `MONGODB_URL` | MongoDB connection string (required) | none; see `.env.example` |
| `PORT`        | Port the server listens on           | `8080`                   |
| `HOST`        | Interface the server binds to        | `localhost`              |

### Populate it

`bun run seed` adds 35 fictional students through the public API, so their recommendations come from the real reactions. Running it again updates them instead of duplicating them.

```bash
SEED_URL=https://matchmaker.mit-sdg.dev SEED_PASSWORD='<pick one>' bun run seed
```

- Without `SEED_URL`, it fills the local backend on http://localhost:8080.
- `SEED_GROUP=original` seeds only the first 25 ([`scripts/seed-people.ts`](scripts/seed-people.ts)).
- `SEED_GROUP=campus` seeds only the 10 newer people with school-specific stories ([`scripts/seed-campus-people.ts`](scripts/seed-campus-people.ts)).

## Known limitations

- A profile photo can still be read by username after its owner unpublishes. The gallery, slides, introduction and profile are already hidden.
- Skip lasts only for the current visit, and whether someone has published before is remembered per browser.
- No unread badges on the Matches and Messages tabs.
- The map itself can't be used from the keyboard; presets and search are the keyboard path.

What we'll tackle before the final demo is in the [beta development plan](documentation/development-plan/beta-update.md#remaining-before-the-final-demo-f7).
