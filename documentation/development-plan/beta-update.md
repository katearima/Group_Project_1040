# Beta (F5) development plan update

## Progress since the alpha (F4)

Everything we planned for the beta sprint is built. Beyond that plan, we added three concepts (Portraying, Picturing and Introducing) to make profiles worth reading. Work landed through pull requests #19 to #26, plus the beta-finish branch.

| Area | What we built | Where |
| --- | --- | --- |
| Viewing people | Full profiles in Discover, Matches and Messages: pitch, slides, gallery, favorites, "why you match" reasons. Others see a short name ("Lena O."). | #19, #21, #22 |
| Portraits and photos | Portraying (drawn figures in palette colors, never skin tones) and Picturing (profile photo, gallery, founders' pitch slides) | #20, #21 |
| Richer profiles | Introducing (pronouns, languages, links, prompts, favorites, what I'm looking for, pitch details), BOTH role and becoming both, founders' needed skills | #19, #21, #22 |
| Better matching | A skills-first weighted score with half credit for related skills; a searchable catalogue of about 300 skills and 90 interests; hour ranges | #21 |
| Discover decisions | Pass (permanent), Skip (this visit), Save for later and its list, returning a saved person to the queue | #24, #26 |
| Profile control | Unpublish and republish; matches still see an unpublished profile | #23 |
| Location | Searchable campus and neighborhood presets in place of typed coordinates (a map picker from #25 was later removed) | #21, #25 |
| Robustness | Server-side Show Interest guard, startup cleanup of old decisions in the feed, per-client rate limit behind the proxy, recoverable errors in Profile, Matches and Messages | beta-finish |

The test suite grew from 166 tests in 11 files at the alpha to 339 tests in 19 files (see [`tests/README.md`](../../tests/README.md)).

## How our plans changed

- **Ten concepts, not five.** Testing the alpha among ourselves showed that a username and a percentage weren't enough to decide on. Rather than adding more fields to ProfileSetting, we split what people show into Portraying, Picturing and Introducing, so each stays small.
- **Skills count most.** The concept design weighed five factors equally. A founder mainly needs someone who can build, so skills now count for 45% and include the skills a founder says they need.
- **See Later became two actions.** *Save for later* keeps someone in a list across visits. *Skip* just moves them back in the queue for this visit, so people can look around without committing.
- **Role change is one-way.** People can become BOTH but not switch back, so existing matches and conversations never lose their basis.
- **Locations.** We replaced typed coordinates with presets and a map. The map did not work reliably on the deployed app, so we removed it; locations now come only from the searchable presets, and other people only see the place name.

## Remaining before the final demo (F7)

1. **User testing (F6, due Dec 7).** We will run four to six sessions with founders and builders from at least two universities on the deployed, populated app, then record tasks, observations and a flaws table.
2. **Fix what testing finds.** The highest-severity flaws come first.
3. **Known limitations to address or explain:**
   - A profile photo can still be read by username after its owner unpublishes; the gallery, slides and profile are already hidden.
   - Skip lasts only for the current visit.
   - Whether someone has published before is remembered per browser.
   - The Matches and Messages tabs have no unread badges, and the chat list shows no last-message preview.
4. **Final report and demo:** design document, final video and presentation.

## Tracking

Task assignments and their status stay in our [product backlog sheet](https://docs.google.com/spreadsheets/d/1XkOPBRA-6CLnmeJ0T4gd80OykMGjANjbTzZeELhs754/edit?usp=sharing).
