# MatchUP

Meet the founders and builders you'd want to start something with. Founders find teammates who can ship their idea, builders find a startup worth joining, and people across MIT, Harvard, BU and Tufts are ranked by skills, interests, availability, university and distance. When both sides show interest it's a match, and a private chat opens.

6.1040 Software Design, Fall 2026. Team: Fidan Huseynova, Ketevan Peranidze, Silk Yu, Raleigh Berman.

**Live app:** https://matchmaker.mit-sdg.dev/ · **[Beta demo video](https://drive.google.com/file/d/11itISLY2OkPGN0i3q77AomKIMB17AIfo/view?usp=sharing)** · [Alpha walkthrough](https://drive.google.com/file/d/1eFvP2ZT7zpum7w1ZEejIvE3hk3y0zp-k/view?usp=sharing)

## What you can do

- **Sign up and build a profile** as a founder, builder or both, then publish it. Pick skills and interests from a searchable catalogue of about 300 skills and 90 interests (type a few letters or an alias like "js"). Hours per week are chosen as ranges, and your location from campus and neighborhood presets or a map.
- **Show who you are:** a drawn figure or a profile photo, a gallery, pronouns, languages, links, prompts, and a few favorites (a song, a food, a local restaurant…). Favorites are shown on your profile but never used for matching.
- **Pitch your startup** as a founder: a one-liner, up to 6 slides or screenshots, the problem, solution and traction, team size, open roles, a deck link, and the skills you need.
- **Set preferences** for skills, interests, universities, distance and hours; they shape your feed.
- **Discover** people one at a time. Each comes with a match percentage, "why you match" reasons and their full profile. You can:
  - **Show interest**;
  - **Save** them for later;
  - **Skip** them for this visit;
  - **Pass**, so they're never shown again.

  Skills count most: a builder who has the skills a founder needs ranks highest, with half credit for related skills.
- **Match:** answer people who are interested in you; when both sides show interest it's a match. Then message your matches, or unmatch.
- **Stay in control:** unpublish your profile to leave everyone's feed while keeping your matches and chats, and republish any time.
- **Get notified** about interest, matches and messages, with no page refreshes.

## Read more

- [User journey](documentation/user-journey.md): Keti and Bumba walk through the beta
- [Concept design](documentation/concept-design.md): the ten concepts and the reactions that connect them
- [Concept contracts](design/concepts/) checked by the framework, the [compositions](design/compositions/) that connect them, and the generated [API and reaction reference](generated/application.md)
- [Design notes](documentation/design-notes.md): visual study, decisions, the alpha and the **beta update** (what changed and why)
- Development plan: [original plan](documentation/development-plan/development-plan.md), [alpha update](documentation/development-plan/sprint-2-summary.md), and the **[beta update](documentation/development-plan/beta-update.md)** (progress since the alpha, what's left before the final demo)
- [Problem framing](documentation/problem-framing/1-domain.md), including the [ethical analysis](documentation/problem-framing/6-ethical-analysis.md), and the [documentation index](documentation/README.md)
- [Test results](tests/output.txt) and [what the tests cover](tests/README.md)
- [`.sync-engine/work/`](.sync-engine/work/): briefs, prompts and run records for the agent-assisted changes (archived run logs, so they mention the paths of the machines they ran on)

**Inspiration:**
- Hinge, for interest that the other person sees and answers.
- Tinder, for one person at a time.
- Linear and Notion, for the calm, paper-like look.
- The course's ConceptBox example, for the Vue setup and the typed API client.

## Run it locally

Needs [Bun](https://bun.sh) 1.4.2 and Podman (for MongoDB).

```bash
bun install
(cd frontend && bun install)
cp .env.example .env     # local MongoDB connection
bun run db:up            # start MongoDB
bun run dev:backend      # API on http://localhost:8080/api
bun run dev:frontend     # app on http://localhost:5173 (second terminal)
```

### Test it

```bash
bun run db:up      # tests need MongoDB
bun test           # concept, integration and restart tests
bun run check      # design contracts, generated files, backend and frontend types
bun run test:save  # re-save the summary to tests/output.txt
```

## Deploy

The app runs on [mit-sdg.dev](https://mit-sdg.dev/apps) following the [class guide](https://61040.github.io/fa26/resources/deploying-apps/): runtime Bun, package directories `.` and `frontend`, build script `build`, start script `start`, health check `/health`. Add MongoDB in the Settings tab and rename its variable to `MONGODB_URL`. The backend serves the API under `/api` and the built frontend everywhere else.
Accounts, sessions, profiles, matches, recommendations, notifications and chats are saved in MongoDB, so a redeploy signs nobody out. Sessions last seven days from last use.

`bun run preview` builds the frontend and serves everything from the backend on http://localhost:3000, the way the deployed app runs.

| Variable      | Meaning                              | Default                  |
| ------------- | ------------------------------------ | ------------------------ |
| `MONGODB_URL` | MongoDB connection string (required) | none; see `.env.example` |
| `PORT`        | Port the server listens on           | `8080`                   |
| `HOST`        | Interface the server binds to        | `localhost`              |

### Populate the app

`scripts/seed.ts` adds 25 fictional students (8 founders, 13 builders, 4 both) through the public API, so their recommendations come from the real reactions. Re-running it updates them instead of duplicating them.

```bash
SEED_URL=https://matchmaker.mit-sdg.dev SEED_PASSWORD='<pick one>' bun run seed
```

Without `SEED_URL` it targets the local backend on http://localhost:8080.

## Known limitations

- A profile photo can still be read by username after its owner unpublishes. The gallery, slides, introduction and profile are already hidden.
- Skip lasts only for the current visit, and whether someone has published before is remembered per browser.
- No unread badges on the Matches and Messages tabs.
- The map itself can't be used from the keyboard; presets and search are the keyboard path.

See the [beta update](documentation/development-plan/beta-update.md) for what we plan to do before the final demo.
