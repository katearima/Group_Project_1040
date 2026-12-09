# Documentation

The [final report](final-report.md) tells the whole story in one place. For more detail, start with the [user journey](user-journey.md) for the story, the [concept design](concept-design.md) for how it works, and the [design notes](design-notes.md) for why it changed.

## Problem framing

| #   | Section                                                                     |
| --- | --------------------------------------------------------------------------- |
| 1   | [Domain](problem-framing/1-domain.md)                                       |
| 2   | [Bad situations](problem-framing/2-bad-situations.md)                       |
| 3   | [Evidence](problem-framing/3-evidence.md)                                   |
| 4   | [Workarounds and comparables](problem-framing/4-workarounds-comparables.md) |
| 5   | [Solution sketch](problem-framing/5-solution-sketch.md)                     |
| 6   | [Ethical analysis (VSD)](problem-framing/6-ethical-analysis.md)             |

## Concepts

The framework-checked contracts. The readable version is the [concept design](concept-design.md).


| #   | Concept                                                | Purpose                                                                                     |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| 1   | [Authenticating](../design/concepts/Authenticating.md) | Account credentials, password hashing, and registration (from the course catalog)           |
| 2   | [Sessioning](../design/concepts/Sessioning.md)         | Time-limited session tokens that name the signed-in account (from the course catalog)       |
| 3   | [ProfileSetting](../design/concepts/ProfileSetting.md) | Founder and builder profiles: role, skills, needed skills, interests, location, visibility  |
| 4   | [MutualMatching](../design/concepts/MutualMatching.md) | Showing interest, passing, matches, and unmatching                                          |
| 5   | [Recommending](../design/concepts/Recommending.md)     | Preferences, ranked recommendations, Save for later, and decisions reflected in the feed    |
| 6   | [Chatting](../design/concepts/Chatting.md)             | Conversations between matched users, kept readable after unmatching                         |
| 7   | [Notifying](../design/concepts/Notifying.md)           | Notifications that name who caused them, with read and dismissed states                     |
| 8   | [Portraying](../design/concepts/Portraying.md)         | A drawn figure and palette color for each person (never a skin tone)                        |
| 9   | [Picturing](../design/concepts/Picturing.md)           | Profile photo, gallery photos, and founders' pitch slides                                   |
| 10  | [Introducing](../design/concepts/Introducing.md)       | Pronouns, languages, links, prompts, favorites, what someone is looking for, pitch details  |

## Compositions

How the concepts are wired into endpoints and reactions.

| #   | Composition                                                  | Associated Concepts                                                         | Primary Interactions & Reactions                                                                                         |
| --- | ------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | [Accounts](../design/compositions/Accounts.md)               | `Authenticating`, `Sessioning`                                              | Registration, sign-in, and sign-out; binds session lifetime                                                              |
| 2   | [Profiles](../design/compositions/Profiles.md)               | `Sessioning`, `ProfileSetting`, `Recommending`, `MutualMatching`            | Create, update, pitch, needed skills, become both, publish and unpublish, view; feed refreshes (Reactions 1, 2 and 3)    |
| 3   | [Matching](../design/compositions/Matching.md)               | `Sessioning`, `ProfileSetting`, `MutualMatching`, `Notifying`, `Recommending` | Guarded Show Interest, Pass, Unmatch; interest and match notifications (Reactions 6 and 8)                              |
| 4   | [Recommendations](../design/compositions/Recommendations.md) | `Sessioning`, `Recommending`, `ProfileSetting`, `MutualMatching`            | Preferences, ranked feed, Save for later and return to feed; feed updates on interest, pass and unmatch (Reactions 4, 5, 10) |
| 5   | [Chatting](../design/compositions/Chatting.md)               | `Sessioning`, `Chatting`, `MutualMatching`, `Notifying`                     | Opens a chat on match (Reaction 7), closes it on unmatch (Reaction 10), notifies on message (Reaction 9)                 |
| 6   | [Notifications](../design/compositions/Notifications.md)     | `Sessioning`, `Notifying`                                                   | Lists all or unread notifications, marks read, dismisses                                                                 |
| 7   | [Portraits](../design/compositions/Portraits.md)             | `Sessioning`, `Portraying`, `Picturing`                                     | Sets a figure; reads how anyone is pictured                                                                              |
| 8   | [Photos](../design/compositions/Photos.md)                   | `Sessioning`, `Picturing`, `ProfileSetting`, `MutualMatching`               | Profile photo, gallery, and pitch slides, with others' shown while visible or matched                                   |
| 9   | [About](../design/compositions/About.md)                     | `Sessioning`, `Introducing`, `ProfileSetting`, `MutualMatching`             | Introductions and pitch details, with others' shown while visible or matched                                            |

## Development plans

| Sprint | Report                                                            |
| -------- | ----------------------------------------------------------------- |
| 1        | [Sprint 1 Development Plan](development-plan/development-plan.md) |
| 2        | [Sprint 2 Summary](development-plan/sprint-2-summary.md)          |
| 3        | [Beta (F5) update](development-plan/beta-update.md)               |

## Supporting contracts

- [Application Types & Shared Computations](../design/types.md)
