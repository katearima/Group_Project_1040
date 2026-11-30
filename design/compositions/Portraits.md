# Portraits

Signed-in users choose their own portrait and read anyone's. Every endpoint first calls
Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any portrait action, without changes. The
session user is always the portrait owner when setting; a request never names whose
portrait it changes.

A portrait does not need a profile: people appear in lists, matches, and chats by account,
so every account can be pictured.

## Set portrait

A signed-in user may [set their portrait](reaction:Portraits.Requests.Set) to an `emoji` and a
`color`. Portraying `setPortrait` refuses an emoji outside the portrait catalogue or a color
outside the palette (`INVALID_PORTRAIT`) without changes. On success the new emoji and color
replace any earlier portrait and the endpoint returns success. Setting the same portrait
again succeeds again.

```endpoints
Portraits.Requests.Set at /avatars/set
```

## Read a portrait

A signed-in user may [read the portrait](reaction:Portraits.Reads.Get) of any account by naming
it as `user`, including their own. Portraying `_getPortrait` supplies the emoji and color.
When that account has no portrait, including an account that does not exist, the endpoint
returns `NO_PORTRAIT`, and the frontend shows a default picture. Reading changes no state.

```endpoints
Portraits.Reads.Get at /avatars/get
```
