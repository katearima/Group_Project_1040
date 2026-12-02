# About

Signed-in users write their own introduction and read other people's. Every endpoint first
calls Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any introduction action, without changes. The
session user is always the owner when writing; a request never names whose introduction it
changes. An introduction is display only: nothing here triggers a recommendation refresh.

## Write an introduction

A signed-in user may [set their introduction](reaction:About.Requests.Set) by supplying every
field: `pronouns`, `languages`, `linkedin`, `github`, `website`, `prompts`, `favorites`, `commitment`,
`start`, `stage`, `workMode`, and `compensation`, with empty text, an empty list, or `NONE`
for anything they leave out. Introducing `setIntroduction` refuses a field that breaks its
rules (`INVALID_INTRODUCTION`) without changes; on success the new introduction replaces any
earlier one and keeps the pitch details.

```endpoints
About.Requests.Set at /about/set
```

## Write pitch details

A signed-in founder, whose profile role is FOUNDER or BOTH, may
[set their pitch details](reaction:About.Requests.SetPitch) by supplying every field:
`problem`, `solution`, `traction`, `teamSize`, `rolesOpen`, and `deckLink`, with empty text,
an empty list, or 0 for anything they leave out. The endpoint reads ProfileSetting
`_getProfile` first: a session user without a profile gets `NO_PROFILE`, and a BUILDER gets
`PITCH_DETAILS_NOT_FOUNDER`, both without changes. Introducing `setPitchDetails` refuses a
field that breaks its rules (`INVALID_PITCH_DETAILS`) without changes; on success the new
pitch details replace earlier ones and keep the rest of the introduction. Pitch details are
display only and change no score.

```endpoints
About.Requests.SetPitch at /about/set-pitch
```

## Read introductions

A signed-in user may [read their own introduction](reaction:About.Reads.Mine); when they have
none the endpoint returns `NO_INTRODUCTION`. Both reads include the pitch details. They may
[read another person's introduction](reaction:About.Reads.View) by naming that account as
`other` while ProfileSetting `_getProfile` shows that person's profile visible, or while it is
hidden and MutualMatching `_getMatches` shows an active match with the session user (the
same condition as viewing the profile). When the profile is missing, or is hidden without an
active match, the endpoint returns `NO_PROFILE`; when it is viewable but its owner has written
no introduction it returns `NO_INTRODUCTION`. Reading changes no state.

```endpoints
About.Reads.Mine at /about/mine
About.Reads.View at /about/view
```
