# Photos

Signed-in users upload and remove their own photos and read other people's. Every endpoint
first calls Sessioning `current` with the supplied session and the flow's
[current instant](computation:currentInstant). Missing, ended, expired, and invented
sessions all return `UNKNOWN_SESSION` before any photo action, without changes. The session
user always owns the photo being changed; a request never names whose photo it changes.
Uploads pass the flow's current instant to Picturing as `uploadedAt`.

## Profile photo

A signed-in user may [set their profile photo](reaction:Photos.Requests.SetProfile) to an
`image`, replacing any earlier one; Picturing `setProfilePhoto` refuses an invalid image
(`INVALID_IMAGE`) without changes. They may [remove it](reaction:Photos.Requests.RemoveProfile);
Picturing refuses when they have none (`NO_PROFILE_PHOTO`).

Like portraits, a profile photo does not need a profile, because people appear in lists,
matches, and chats by account. A signed-in user may
[read the profile photo](reaction:Photos.Reads.Profile) of any account, including their own,
by naming it as `user`. When that account has no profile photo, including an account that
does not exist, the endpoint returns `NO_PHOTO`, and the frontend shows the person's figure
instead. Reading changes no state.

```endpoints
Photos.Requests.SetProfile at /photos/set-profile
Photos.Requests.RemoveProfile at /photos/remove-profile
Photos.Reads.Profile at /photos/profile
```

## Gallery

A signed-in user may [add a gallery photo](reaction:Photos.Requests.Add) with an `image`
and a `caption` (empty for none); on success the endpoint returns the new `photo`. Picturing
refuses an invalid image or a caption over 140 characters (`INVALID_IMAGE`) and a fifth
photo (`GALLERY_FULL`). They may [remove one of their photos](reaction:Photos.Requests.Remove);
a photo that is not theirs or does not exist is refused alike (`PHOTO_NOT_FOUND`).

A signed-in user may [read their own gallery](reaction:Photos.Reads.MyGallery) at any time,
whether or not they have a profile. They may [read another person's gallery](reaction:Photos.Reads.Gallery)
by naming that account as `other` while ProfileSetting `_getProfile` shows that person's
profile visible, or while it is hidden and MutualMatching `_getMatches` shows an active match
with the session user, the same condition as viewing the profile; otherwise the endpoint returns
`NO_PROFILE`, so an unmatched hidden profile's gallery is indistinguishable from a missing one. Both
answer `photos`, each with its `photo`, `image`, and `caption`, oldest first. Reading changes
no state.

```endpoints
Photos.Requests.Add at /photos/add
Photos.Requests.Remove at /photos/remove
Photos.Reads.MyGallery at /photos/my-gallery
Photos.Reads.Gallery at /photos/gallery
```

## Pitch slides

A signed-in founder, whose profile role is FOUNDER or BOTH, may
[add a pitch slide](reaction:Photos.Requests.AddSlide) with an `image` and a `caption` (empty
for none); on success the endpoint returns the new `slide`. The endpoint reads ProfileSetting
`_getProfile` first: a session user without a profile gets `NO_PROFILE`, and a BUILDER gets
`SLIDES_NOT_FOUNDER`, both without changes. Picturing refuses an invalid image or a caption
over 140 characters (`INVALID_IMAGE`) and a seventh slide (`PITCH_FULL`). Pitch slides are
separate from the gallery and do not count toward its four photos. A signed-in user may
[remove one of their slides](reaction:Photos.Requests.RemoveSlide) whatever their role; a
slide that is not theirs or does not exist is refused alike (`PHOTO_NOT_FOUND`).

A signed-in user may [read their own slides](reaction:Photos.Reads.MySlides) at any time. They
may [read another person's slides](reaction:Photos.Reads.Slides) by naming that account as
`other` under the same visibility condition as the gallery: while ProfileSetting
`_getProfile` shows that person's profile visible, or while it is hidden and MutualMatching
`_getMatches` shows an active match with the session user, and otherwise `NO_PROFILE`. Both answer
`slides`, each with its `slide`, `image`, and `caption`, oldest first. Reading changes no state.
Slides are display only and change no score.

```endpoints
Photos.Requests.AddSlide at /photos/add-slide
Photos.Requests.RemoveSlide at /photos/remove-slide
Photos.Reads.MySlides at /photos/my-slides
Photos.Reads.Slides at /photos/slides
```
