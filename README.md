# MatchUP

**Find the people you'd start something with.** Founders find builders who can ship their idea; builders find a startup worth joining. MatchUP ranks students across Boston-area schools by skills, interests, availability, university and distance. When both sides show interest, it's a match and a private chat opens.

6.1040 Software Design, Fall 2026 · Fidan Huseynova, Ketevan Peranidze, Silk Yu, Raleigh Berman

**[Final report](documentation/final-report.md)** · **[Live app](https://matchmaker.mit-sdg.dev/)** · [Beta demo video](https://drive.google.com/file/d/11itISLY2OkPGN0i3q77AomKIMB17AIfo/view?usp=sharing)** · [Alpha walkthrough](https://drive.google.com/file/d/1eFvP2ZT7zpum7w1ZEejIvE3hk3y0zp-k/view?usp=sharing)

## What you can do

- **Build a profile** as a founder, builder or both (switch any time): skills and interests from a searchable catalogue, hours per week, and a location from presets or a map. Then publish it.
- **Show who you are:** a drawn figure or photo, a gallery, prompts and favorites. Founders add a pitch with slides and the skills they need.
- **Discover** people one at a time, each with a match percentage and *why you match*. Show interest, **Save** for later, **Skip** for now, or **Pass** for good.
- **Match and chat:** add a short note when you show interest, answer the people interested in you, and chat once it's mutual. Unmatch any time.
- **Stay in control:** hide your profile to leave every feed while keeping your matches and chats.
- **Live updates:** interest, matches and messages arrive as notifications, with no page refreshes.

## Deliverables

Start with the **[final report](documentation/final-report.md)**: the problem, our design and how it changed, the implementation, and what the user study taught us.

| Phase | Deliverable | Where |
| --- | --- | --- |
| F1 | Project pitch | Presented in class |
| F2 | Problem framing: domain, bad situations, evidence, comparables, solution sketch | [`documentation/problem-framing/`](documentation/problem-framing/) |
| F2 | Ethical analysis (value sensitive design) | [6-ethical-analysis.md](documentation/problem-framing/6-ethical-analysis.md) |
| F3 | Concept design | [concept-design.md](documentation/concept-design.md), with the framework-checked contracts in [`design/`](design/) |
| F3 | Development plan | [development-plan.md](documentation/development-plan/development-plan.md) |
| F4 | Alpha checkpoint | [Sprint 2 summary](documentation/development-plan/sprint-2-summary.md), [design notes: alpha](documentation/design-notes.md#alpha-update), [alpha walkthrough video](https://drive.google.com/file/d/1eFvP2ZT7zpum7w1ZEejIvE3hk3y0zp-k/view?usp=sharing) |
| F5 | Beta checkpoint | [Beta update](documentation/development-plan/beta-update.md), [design notes: beta](documentation/design-notes.md#beta-update), [beta demo video](https://drive.google.com/file/d/11itISLY2OkPGN0i3q77AomKIMB17AIfo/view?usp=sharing) |
| F6 | User testing | [Task list](user-study/tasks.md), [recordings and session reports](user-study/recordings.md), [summary of issues](user-study/summary-of-issues.md) |
| F7 | Improvements from the user study | [fixes.md](user-study/fixes.md), live in the [deployed app](https://matchmaker.mit-sdg.dev/) |
| F7 | Project report | [final-report.md](documentation/final-report.md) |
| F7 | Individual reflections | In each team member's personal repository |
| All | Deployed app | https://matchmaker.mit-sdg.dev/ |
| All | Project management | [Product backlog](https://docs.google.com/spreadsheets/d/1XkOPBRA-6CLnmeJ0T4gd80OykMGjANjbTzZeELhs754/edit?usp=sharing) (tasks, owners and status by sprint) |
| All | Source code and tests | [`src/`](src/) (backend), [`frontend/`](frontend/) (Vue app), [tests](tests/README.md) and the [latest run](tests/output.txt) |

## Read more

| | |
| --- | --- |
| [User journey](documentation/user-journey.md) | Keti and Bumba, from sign-up to a team |
| [Design notes](documentation/design-notes.md) | Visual study, key decisions, and what changed at the alpha and beta |
| [Documentation index](documentation/README.md) | Every concept and composition contract, and the earlier plans |
| [Team](team.md) | Who we are |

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

