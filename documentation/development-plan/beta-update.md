# Beta (F5) development plan update

## Progress since the alpha (F4)

Everything planned for the beta is built, plus three concepts (Portraying, Picturing and Introducing) that make profiles worth reading.

| Area | What we built | PRs |
| --- | --- | --- |
| Viewing people | Full profiles in Discover, Matches and Messages: pitch, slides, gallery, favorites, *why you match*. Others see a short name ("Lena O."). | #19, #21, #22 |
| Portraits and photos | Drawn figures in palette colors, never skin tones; profile photo, gallery, founders' pitch slides | #20, #21 |
| Richer profiles | Introductions (pronouns, languages, links, prompts, favorites, pitch details), the BOTH role, founders' needed skills | #19, #21, #22 |
| Better matching | Skills-first score with half credit for related skills; a searchable catalogue of ~300 skills and ~90 interests; hour ranges | #21 |
| Discover decisions | Pass (permanent), Skip (this visit), Save for later and its list | #24, #26 |
| Profile control | Unpublish and republish; matches still see an unpublished profile | #23 |
| Location | Campus and neighborhood presets plus an OpenStreetMap map | #25, #28, #30 |
| Robustness | Server-side Show Interest guard, cleanup of old decisions, a per-client rate limit, recoverable errors | #27 |
| Sessions | Saved across redeploys and renewed while in use, ending random logouts | #31 |

Tests grew from 166 in 11 files at the alpha to **347 in 20 files** ([details](../../tests/README.md)). The deployed app is populated with fictional students for testers to meet.

## Designing for people

Most of the beta was about making the app feel human, which mostly meant profiles: they are how a person appears and is judged.

- **Last names stay hidden.** Workplace discrimination and implicit bias are real, especially for minority groups, so others see "Lena O.".
- **Avatars took three tries.** Planet textures didn't feel like people. Emoji looked better but still felt off. We settled on abstract line-art headshots in colors no human skin has, so an avatar can't signal race. Building a full customizer would have raised hard questions (do we need religious accessories?), and the simpler figure sidesteps them.
- **A cleaner, livelier look:** calmer layouts with colorful clip art for warmth.
- **Discover works like a dating app.** One person at a time, casual and personal, as we pitched it from the start.

## How our plans changed

- **Ten concepts, not five.** A username and a percentage weren't enough to decide on, so we split what people show into three small concepts instead of growing ProfileSetting.
- **Skills count most.** The concept design weighed five factors equally. Founders mainly need someone who can build, so skills now count for 45%.
- **See Later became Save and Skip.** Save keeps someone across visits; Skip only defers them for this visit.
- **Role change is one-way.** You can become BOTH but not switch back, so existing matches never lose their basis.
- **Locations come from presets and a map**, not typed coordinates. Coordinates are rounded and others only see the place name.

## Remaining before the final demo (F7)

1. **User testing (F6, due Dec 7):** four to six sessions with founders and builders from at least two universities on the deployed app, recording tasks, observations and a flaws table.
2. **Fix what testing finds**, most severe first.
3. **Known limitations** to fix or explain:
   - An unpublished person's profile photo can still be fetched by username.
   - Skip lasts one visit, and "has published before" is remembered per browser.
   - No unread badges on Matches and Messages, and no last-message preview in the chat list.
   - The map can't be used from the keyboard (presets and search can).
4. **Final report, video and presentation.**

Task assignments and status live in our [product backlog sheet](https://docs.google.com/spreadsheets/d/1XkOPBRA-6CLnmeJ0T4gd80OykMGjANjbTzZeELhs754/edit?usp=sharing).
