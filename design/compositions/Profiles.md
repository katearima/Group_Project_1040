# Profiles

Signed-in users create, edit, and publish their own profile. Every endpoint first calls
Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any profile or recommendation action,
without changing state. The session user is always the profile owner; a request never
names whose profile it changes.

ProfileSetting checks and changes each profile atomically and owns every validation and
publication rule. The composition forwards its refusals without separate checks.

## Recommendation refresh

Publishing (Reaction 1), updating a profile, setting a startup pitch or needed skills (Reaction 2), and
changing role each cause the same recommendation refresh, owned by
one internal reaction per trigger: a successful ProfileSetting `publishProfile` [refreshes the user's recommendations](reaction:Profiles.Refreshing.RefreshOnPublish),
as do a successful `updateProfile` [after an update](reaction:Profiles.Refreshing.RefreshOnUpdate),
a successful `setStartupPitch` [after a new pitch](reaction:Profiles.Refreshing.RefreshOnPitch),
a successful `setNeededSkills` [after new needed skills](reaction:Profiles.Refreshing.RefreshOnNeeds),
and a successful `setRole` [after a role change](reaction:Profiles.Refreshing.RefreshOnRoleChange).
A role change can also narrow the compatible roles (to BUILDER), so it also deactivates the
recommendations that are no longer allowed; see Change role.
Recommendations triggers the same refresh after saved preferences. A refused action
triggers nothing. After its trigger, the reaction reads ProfileSetting
`_recommendationData` for that user fresh. Only when that profile is
visible does it read ProfileSetting `_visibleCandidates` for the session user: every
visible profile, other than the user's own, with a compatible role (any pair except two BUILDERs),
oldest first. For each candidate it calls
Recommending `refreshRecommendation` twice, once with the session user as viewer and once
with the candidate as viewer, each time passing the viewer's data first and the
candidate's data second. Recommending scores the pair from that data and its own stored
preferences, creating an AVAILABLE recommendation or updating the score while keeping an
existing status.

Each triggering endpoint answers only after its flow settles, that is, after every refresh
the change caused has completed, including when there is nothing to refresh. A hidden profile refreshes
nothing; its changes take effect when it is next published. Two builders never receive
recommendations for each other because `_visibleCandidates` returns only compatible roles;
two founders do, and a BOTH profile is a candidate for every other visible profile.
Profile data that ProfileSetting accepted is always valid recommendation data, and the
candidates exclude the session user, so the refreshes are not expected to refuse.

Skills and interests lists travel unchanged: the endpoints pass the request lists to
ProfileSetting as supplied, and the refresh passes the lists returned by ProfileSetting
queries to Recommending as returned.

Refreshes for different pairs are separate Recommending actions and are not atomic with
the profile change or with each other. If a refresh faults, the endpoint reports the fault;
the profile change and any refreshes already made remain. Retrying the same request is safe
for publish (publishing a visible profile succeeds again), updates, set pitch, and change role
(the same values are written again), and set preferences (see Recommendations), and any later
publish, update, pitch, role, or preference change recomputes every pair of that user.

Flows for different users are not serialized against each other. When two users' changes
interleave, a pair's score can be computed from the other user's slightly older data and
stays stale until either user's next publish, update, pitch, or preference change refreshes
that pair. Statuses are never affected. This is an accepted deviation from the prose
design's rule that reactions finish before the next request involving the same users.

## Create profile

A signed-in user may [create their profile](reaction:Profiles.Requests.Create) with a
role, name, university, major, graduation year, skills, experience, interests, location
with latitude and longitude, and weekly availability. ProfileSetting `createProfile`
refuses a second profile (`PROFILE_ALREADY_EXISTS`) and invalid data (`INVALID_PROFILE`).
On success the profile is hidden, has no startup pitch, and the endpoint returns its
identity. No recommendations are created until it is published.

```endpoints
Profiles.Requests.Create at /profiles/create
```

## Update profile

A signed-in user may [update their profile](reaction:Profiles.Requests.Update), supplying
every editable field. ProfileSetting `updateProfile` refuses a missing profile
(`UPDATE_PROFILE_NOT_FOUND`), invalid data (`INVALID_PROFILE_UPDATE`), and changes that
would leave a visible profile incomplete (`UPDATE_WOULD_UNPUBLISH`). Refusals change
nothing and refresh nothing. On success the role, startup pitch, and visibility are
unchanged, the recommendation refresh runs, and the endpoint returns success.

```endpoints
Profiles.Requests.Update at /profiles/update
```

## Set startup pitch

A signed-in founder, whose role is FOUNDER or BOTH, may [set their startup pitch](reaction:Profiles.Requests.SetPitch).
ProfileSetting `setStartupPitch` refuses a missing profile (`PITCH_PROFILE_NOT_FOUND`), a
BUILDER profile (`PITCH_NOT_FOUNDER`), and an empty pitch (`EMPTY_PITCH`). On success the
recommendation refresh runs and the endpoint returns success. Pitch text adds no points to
any score.

```endpoints
Profiles.Requests.SetPitch at /profiles/set-pitch
```

## Set needed skills

A signed-in founder, whose role is FOUNDER or BOTH, may [set the skills they need](reaction:Profiles.Requests.SetNeededSkills)
in teammates, supplying the whole list (an empty list clears it). ProfileSetting
`setNeededSkills` refuses a missing profile (`NEEDS_PROFILE_NOT_FOUND`), a BUILDER profile
(`NEEDS_NOT_FOUNDER`), and more than 8 entries or an empty entry (`INVALID_NEEDED_SKILLS`),
without changes. On success the recommendation refresh runs and the endpoint returns
success. Needed skills are optional, so publishing never requires them.

```endpoints
Profiles.Requests.SetNeededSkills at /profiles/set-needed-skills
```

## Change role

A signed-in user may [change their role](reaction:Profiles.Requests.SetRole) to FOUNDER,
BUILDER, or BOTH, in any direction and as often as they like, supplying a `pitch` (empty by
default). ProfileSetting `setRole` refuses a missing profile (`ROLE_PROFILE_NOT_FOUND`), a role
that is not one of the three (`INVALID_ROLE`), and a visible profile that would become a founder
without any pitch, stored or supplied (`ROLE_PITCH_REQUIRED`), without changes. A nonempty pitch
for a founder role is saved in the same step, so a visible profile stays complete and visible.
Changing to BUILDER keeps the pitch and needed skills, hidden and unused, so choosing a founder
role again brings them back. Choosing the role the profile already has succeeds and changes
nothing. On success the endpoint answers with the new role after the flow settles.

Two kinds of reactions follow a successful `setRole`. The recommendation refresh above adds or
updates every pair the new role allows. A role that no longer allows some pairs (two BUILDERs)
[deactivates the user's recommendations](reaction:Profiles.Refreshing.DeactivateForwardOnRoleChange)
of each profile ProfileSetting `_incompatibleCandidates` names, and
[theirs of the user](reaction:Profiles.Refreshing.DeactivateBackOnRoleChange), when still eligible,
like hiding does. The refresh touches only compatible pairs and the deactivation only incompatible
ones, so the two never act on the same pair and their order does not matter. A pair deactivated
this way keeps its status and returns when a later role change makes it compatible again.
Decisions already recorded in MutualMatching stay; existing matches and their conversations are
not affected.

```endpoints
Profiles.Requests.SetRole at /profiles/set-role
```

## Publish profile

A signed-in user may [publish their profile](reaction:Profiles.Requests.Publish).
ProfileSetting `publishProfile` refuses a missing profile (`PUBLISH_PROFILE_NOT_FOUND`)
and an incomplete one (`PROFILE_INCOMPLETE`) without changes. On success the profile is
visible, the recommendation refresh runs (Reaction 1), and the endpoint returns success.
Publishing an already visible profile succeeds again and refreshes again. Publishing a
previously hidden profile keeps every earlier recommendation status.

```endpoints
Profiles.Requests.Publish at /profiles/publish
```

## Hide profile

A signed-in user with a visible profile may [hide their profile](reaction:Profiles.Requests.Hide).
ProfileSetting `hideProfile` refuses a missing or already-hidden profile (`PROFILE_NOT_VISIBLE`)
without changes. On success the profile becomes hidden (`visible` is false), Reaction 3
deactivates its active recommendations in both directions, and the endpoint returns success
only after its flow settles.

When ProfileSetting `hideProfile` succeeds (Reaction 3), two internal reactions deactivate
every eligible recommendation involving the user: [from the user to each visible compatible candidate](reaction:Profiles.Refreshing.DeactivateForwardOnHide)
and [from each visible compatible candidate to the user](reaction:Profiles.Refreshing.DeactivateBackOnHide).
Each reads ProfileSetting `_visibleCandidates` and Recommending `_recommendation` with `eligible`
true, then calls Recommending `deactivateRecommendation` (preserving `status`). Publishing
again later (`RefreshOnPublish`) sets `eligible` back to true while keeping earlier statuses.

```endpoints
Profiles.Requests.Hide at /profiles/hide
```

## Read own profile

A signed-in user may [read their own profile](reaction:Profiles.Reads.Mine). ProfileSetting
`_getProfile` supplies every field, including the coordinates, which only the owner sees,
and the needed skills (empty for builders).
When the session user has no profile, the endpoint returns `NO_PROFILE`. Reading changes
no state.

```endpoints
Profiles.Reads.Mine at /profiles/mine
```

## View another profile

A signed-in user may [view another person's profile](reaction:Profiles.Reads.View) by
naming that person's account as `other`. A profile can be viewed when ProfileSetting
`_getProfile` for `other` shows `visible: true`, or when it shows `visible: false` and
MutualMatching `_getMatches` shows an active match between the session user and `other`
(so matched users can still see a partner's profile after they hide it). In either case the
endpoint returns its role, display name (first name and last initial, from `displayName`) as
`name`, university, major, graduation year, skills, experience, interests, location, weekly
availability, needed skills (empty for builders), and startup pitch when there is one. It
never returns the latitude and longitude, which only the owner sees, the full name (only
`/profiles/mine` answers it), the profile identity, or the visibility flag. When `other` has
no profile, or has one that is hidden and not matched with the session user, the endpoint
returns `NO_PROFILE`, so an unmatched hidden profile is indistinguishable from a missing one.
A user may view their own visible profile this way. Viewing visible profiles is not limited
to matches, because every visible profile is already shown to people with a compatible role.
Reading changes no state.

```endpoints
Profiles.Reads.View at /profiles/view
```

## Deferred

- The ProfileSetting guard on Show Interest (see Matching).
