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
by naming that account as `other` only while ProfileSetting `_getProfile` shows that person's
profile visible, the same condition as viewing the profile; otherwise the endpoint returns
`NO_PROFILE`, so a hidden profile's gallery is indistinguishable from a missing one. Both
answer `photos`, each with its `photo`, `image`, and `caption`, oldest first. Reading changes
no state.

```endpoints
Photos.Requests.Add at /photos/add
Photos.Requests.Remove at /photos/remove
Photos.Reads.MyGallery at /photos/my-gallery
Photos.Reads.Gallery at /photos/gallery
```
