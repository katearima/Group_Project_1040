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

Deferred integrations:

- ProfileSetting: require visible profiles with compatible roles for Show Interest.
This integration is not linked. Chatting's reactions to matching (opening a
conversation on a match and closing it on unmatch) are described in Chatting, and
updating feeds after interest, passing, or unmatching is described in Recommendations. Until the ProfileSetting guard is added, the target
identity is not checked against registered accounts. Interest in an unregistered identity
records a decision and notification that no signed-in user can see.

## Show interest

A signed-in user may [show interest](reaction:Matching.Requests.ShowInterest) in another
person. MutualMatching `showInterest` takes the session user as `from` and the other
person as `to`. It refuses self-interest (`INTEREST_IN_SELF`), an existing match
(`INTEREST_ALREADY_MATCHED`), or any prior decision, including a pass or unmatch
(`INTEREST_ALREADY_DECIDED`). Refusals record nothing and send no notifications;
repeating a successful request is refused.

The same endpoint reaction attempts the notifications for Reactions 6 and 8 before
returning whether a match was created. There is no separate internal reaction. All
notifications use the flow's instant as `createdAt`.

- If a match was created (Reaction 8), Notifying `notify` sends "It's a match!" first to
  the session user, then to the other person, each with
  [their matches link](computation:matchesLink). Each names the other person of the pair as
  `actor`, with an empty preview.
- Otherwise (Reaction 6), the reaction reads MutualMatching `_decision` from the other
  person to the session user. Unless it is PASSED, `notify` sends that person
  "Someone is interested in you!" with the session user as `actor`, an empty preview, and the
  [sender's profile link](computation:profileLink). The frontend shows the actor's display
  name, which the Interested in You list already reveals to the recipient.

Notifications are best-effort in this in-memory version. Recording a decision and
creating notifications have separate owners and are not atomic. If `notify` faults,
the endpoint reports the fault instead of the match outcome. The decision, any match,
and any notifications already created remain; one match notification may exist without
the other.

Retrying Show Interest returns `INTEREST_ALREADY_DECIDED` or `INTEREST_ALREADY_MATCHED`
and cannot recover a lost notification. The interested-in-you and matches lists read
MutualMatching directly and remain authoritative. `notify` only refuses empty messages;
these fixed messages are nonempty. Notification recovery is deferred until persistence
is added.

Show Interest answers only after its flow settles, so a conversation opened by a new
match already exists when the endpoint reports it.

```endpoints
Matching.Requests.ShowInterest at /matching/show-interest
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
MutualMatching `_getInterestedInYou` returns account identities for the session user,
earliest interest first, excluding people they passed on or matched with. It returns an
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
