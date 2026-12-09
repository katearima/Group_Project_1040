# Matching

Signed-in users can show interest, pass, unmatch, and list incoming interests and matches.
Every endpoint first calls Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any matching or notification action,
without changing state. The session determines who acts; the requested account identity
identifies only the other person.

MutualMatching checks and updates pair rules atomically. The composition forwards its
refusals without separate checks. Concurrent requests cannot create duplicate decisions
or matches.

Show Interest reads ProfileSetting to check that the other person is someone the session
user could meet. Chatting's reactions to matching (opening a conversation on a match and
closing it on unmatch) are described in Chatting, and updating feeds after interest, passing,
or unmatching is described in Recommendations.

## Show interest

A signed-in user may [show interest](reaction:Matching.Requests.ShowInterest) in another
person they could meet. Before calling Sessioning `current`, the reaction reads Sessioning
`_active` for the session user, so it can check the other person against the request itself,
and then reads ProfileSetting `_visibleCandidates` for the session user: the other person must appear there, which means the session user has a profile and the
other person has a published profile with a compatible role (two builders never meet). It also
reads MutualMatching `_decision` from the other person to the session user: answering someone
who already showed interest is allowed even if their profile is no longer a candidate, for
example because they unpublished it, unless ProfileSetting `_incompatibleCandidates` for the
session user names them (a role change since the interest made them two builders). When neither
holds, including interest in oneself, in an unknown account, in an unpublished profile, or in
answering interest from someone whose role no longer fits, a
[separate reaction on the same path](reaction:Matching.Requests.ShowInterestUnavailable)
returns `NO_PROFILE` without changes, so an unpublished profile is indistinguishable from a
missing one. That reaction also calls Sessioning `current` first, so an invalid session is
still refused with `UNKNOWN_SESSION`.

The request may carry a `note` (default empty): a short line saying why, so someone can
"cold pitch" before a match without opening a conversation. Messaging itself stays
match-only.

When the guard holds, MutualMatching `showInterest` takes the session user as `from`, the
other person as `to`, and the note. It refuses a note longer than 200 characters
(`INTEREST_NOTE_TOO_LONG`), self-interest (`INTEREST_IN_SELF`), an existing match
(`INTEREST_ALREADY_MATCHED`), or any prior decision, including a pass or unmatch
(`INTEREST_ALREADY_DECIDED`). Refusals record nothing and send no notifications;
repeating a successful request is refused.

The same endpoint reaction attempts the notifications for Reactions 6 and 8 before
returning whether a match was created. There is no separate internal reaction. All
notifications use the flow's instant as `createdAt`.

- If a match was created (Reaction 8), Notifying `notify` sends "It's a match!" first to
  the session user, then to the other person, each with
  [their matches link](computation:matchesLink). Each names the other person of the pair as
  `actor`. The session user's notification has an empty preview; the other person's carries
  the session user's note as its preview (shortened by
  [the message preview](computation:messagePreview)), empty when there is no note.
- Otherwise (Reaction 6), the reaction reads MutualMatching `_decision` from the other
  person to the session user. Unless it is PASSED, `notify` sends that person
  "Someone is interested in you!" with the session user as `actor`, the note as its preview
  (shortened the same way, empty when there is no note), and the
  [sender's profile link](computation:profileLink). The frontend shows the actor's display
  name, which the Interested in You list already reveals to the recipient.

Notifications are best-effort. Recording a decision and
creating notifications have separate owners and are not atomic. If `notify` faults,
the endpoint reports the fault instead of the match outcome. The decision, any match,
and any notifications already created remain; one match notification may exist without
the other.

Retrying Show Interest returns `INTEREST_ALREADY_DECIDED` or `INTEREST_ALREADY_MATCHED`
and cannot recover a lost notification. The interested-in-you and matches lists read
MutualMatching directly and remain authoritative. `notify` only refuses empty messages;
these fixed messages are nonempty. Lost notifications are not recovered.

Show Interest answers only after its flow settles, so a conversation opened by a new
match already exists when the endpoint reports it.

```endpoints
Matching.Requests.ShowInterest at /matching/show-interest
Matching.Requests.ShowInterestUnavailable at /matching/show-interest
```

```computations
profileLink(user: Authenticating.Account) : String
  Produces the navigation link /profile/<user> for the given account identity.
matchesLink(user: Authenticating.Account) : String
  Produces the recipient's own matches navigation link, /matches, for the given account.
```

## Pass

A signed-in user may [pass](reaction:Matching.Requests.Pass) on incoming interest or on a
person in their recommendations. The reaction reads MutualMatching `_decision` from the
other person to the session user and Recommending `_recommendation` from the session user
to the other person. Unless the incoming decision is INTERESTED or a recommendation exists,
it returns `NO_INCOMING_INTEREST` without changes. This also rejects self-passes.

When either guard holds, MutualMatching `pass` uses the session user as `from`. It refuses
an existing match (`PASS_ALREADY_MATCHED`) or prior interest (`PASS_AFTER_INTEREST`).
Otherwise it records PASSED or keeps the existing pass, waits for Reaction 5 to mark any
recommendation PASSED, and returns success. Repeating an eligible pass succeeds without
changes. The person leaves the user's interested-in-you list, feed, and saved list, and no
notification is sent.

```endpoints
Matching.Requests.Pass at /matching/pass
```

## Unmatch

A signed-in user may [unmatch](reaction:Matching.Requests.Unmatch) a current match.
MutualMatching `unmatch` takes the session user as `user`. If no match connects them to
the other person, including a self-request or a pair they don't belong to, it returns
`NOT_MATCHED` without changes.

On success, one atomic action removes the match and sets both decisions to PASSED.
The endpoint then returns success. Neither person can show interest again, and a repeated
unmatch returns `NOT_MATCHED`. Unmatching sends no notification and leaves existing
notifications untouched. Unmatch answers only after its flow settles, so their
conversation is already closed and both feeds are updated when the endpoint reports success.

```endpoints
Matching.Requests.Unmatch at /matching/unmatch
```

## Interested in you

A signed-in user may [list incoming interests](reaction:Matching.Reads.InterestedInYou).
MutualMatching `_getInterestedInYou` returns account identities for the session user, each with
the full note that came with the interest (empty when none), earliest interest first,
excluding people they passed on or matched with. People whom ProfileSetting
`_incompatibleCandidates` names for the session user are left out too, since they could not be
answered (a role change made the pair two builders); they return if a role changes back. It returns an
empty list when there are none. Users cannot read someone else's incoming interests;
reading changes no state.

```endpoints
Matching.Reads.InterestedInYou at /matching/interested-in-you
```

## Matches

A signed-in user may [list their matches](reaction:Matching.Reads.Matches).
MutualMatching `_getMatches` returns account identities for the session user, oldest
match first, or an empty list. Users cannot read someone else's matches; reading changes
no state.

```endpoints
Matching.Reads.Matches at /matching/matches
```
