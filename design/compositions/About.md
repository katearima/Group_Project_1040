# About

Signed-in users write their own introduction and read other people's. Every endpoint first
calls Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any introduction action, without changes. The
session user is always the owner when writing; a request never names whose introduction it
changes. An introduction is display only: nothing here triggers a recommendation refresh.

## Write an introduction

A signed-in user may [set their introduction](reaction:About.Requests.Set) by supplying every
field: `pronouns`, `languages`, `linkedin`, `github`, `website`, `prompts`, `commitment`,
`start`, and `stage`, with empty text, an empty list, or `NONE` for anything they leave out.
Introducing `setIntroduction` refuses a field that breaks its rules (`INVALID_INTRODUCTION`)
without changes; on success the new introduction replaces any earlier one.

```endpoints
About.Requests.Set at /about/set
```

## Read introductions

A signed-in user may [read their own introduction](reaction:About.Reads.Mine); when they have
none the endpoint returns `NO_INTRODUCTION`. They may
[read another person's introduction](reaction:About.Reads.View) by naming that account as
`other` only while ProfileSetting `_getProfile` shows that person's profile visible, the same
condition as viewing the profile. When the profile is hidden or missing the endpoint returns
`NO_PROFILE`; when it is visible but its owner has written no introduction it returns
`NO_INTRODUCTION`. Reading changes no state.

```endpoints
About.Reads.Mine at /about/mine
About.Reads.View at /about/view
```
