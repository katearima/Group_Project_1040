# Picturing

## Purpose

Let each person show real pictures of themselves and their work: one profile photo that
stands for them wherever they appear, a small gallery of photos (a prototype, a team, a
project) that rounds out their profile, and a short run of pitch slides (slides exported as
images, product screenshots) that show a startup idea at a glance.

## Principle

Keti uploads a JPEG of herself as her profile photo; anyone who reads her profile photo now
gets that image. Later she uploads a different one, which replaces the first, and then
removes it, so she has none. She adds a photo of her robot with the caption "Robot arm v2"
and a photo of her hackathon team without a caption; her gallery answers both, oldest first.
She tries to add a text file renamed to look like an image, and an image far larger than
allowed; both are refused. With four gallery photos, a fifth is refused until she removes
one. Bumba cannot remove Keti's gallery photo; to him it does not exist. Separately, Bumba adds
his problem slide captioned "Farmers guess when to water" and a screenshot of his app; his
pitch slides answer both, oldest first, and do not count toward his gallery. With six pitch
slides, a seventh is refused until he removes one.

## Types

```types
external User
  The opaque identity of the person a photo belongs to.
opaque Image
  An image as a data URL: data:image/jpeg, data:image/png, or data:image/webp followed by ;base64, and the encoded bytes.
```

## State

```state
a set of ProfilePhotos with
  a unique owner User
  an image Image
  an uploadedAt DateTime

a seq of GalleryPhotos with
  an owner User
  an image Image
  a caption String
  an uploadedAt DateTime

a seq of PitchSlides with
  an owner User
  an image Image
  a caption String
  an uploadedAt DateTime

Rule: A User has at most one ProfilePhoto, at most 4 GalleryPhotos, and at most 6 PitchSlides.
Rule: An image is valid only when its data URL names JPEG, PNG, or WebP, its bytes begin with that format's signature, and it decodes to at most 360000 bytes.
Rule: A caption has at most 140 characters; an empty caption means no caption.
Rule: uploadedAt is supplied by the caller; Picturing never reads a clock.
Rule: GalleryPhotos and PitchSlides are kept in upload order.
```

## Actions

```actions
setProfilePhoto (user: User, image: Image, uploadedAt: DateTime) : returns ()
  where image is not valid
  then
    refuses INVALID_IMAGE "Choose a JPEG, PNG, or WebP image under 350 KB."
  where image is valid
  then
    set the ProfilePhoto with owner user to image and uploadedAt, creating it if user has none
    returns

removeProfilePhoto (user: User) : returns ()
  where user has no ProfilePhoto
  then
    refuses NO_PROFILE_PHOTO "You have no profile photo."
  where user has a ProfilePhoto
  then
    delete the ProfilePhoto with owner user
    returns

addGalleryPhoto (user: User, image: Image, caption: String, uploadedAt: DateTime) : returns (photo: GalleryPhoto)
  where image is not valid or caption has more than 140 characters
  then
    refuses INVALID_IMAGE "Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters."
  where image is valid, caption has at most 140 characters, and user already has 4 GalleryPhotos
  then
    refuses GALLERY_FULL "You can have up to 4 gallery photos. Remove one first."
  where image is valid, caption has at most 140 characters, and user has fewer than 4 GalleryPhotos
  then
    append a new GalleryPhoto with owner user, image, caption trimmed, and uploadedAt
    bind photo to that GalleryPhoto
    returns photo

removeGalleryPhoto (user: User, photo: GalleryPhoto) : returns ()
  where photo is not in GalleryPhotos or its owner is not user
  then
    refuses PHOTO_NOT_FOUND "No such photo."
  where photo is in GalleryPhotos and its owner is user
  then
    delete photo
    returns

addPitchSlide (user: User, image: Image, caption: String, uploadedAt: DateTime) : returns (slide: PitchSlide)
  where image is not valid or caption has more than 140 characters
  then
    refuses INVALID_IMAGE "Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters."
  where image is valid, caption has at most 140 characters, and user already has 6 PitchSlides
  then
    refuses PITCH_FULL "You can have up to 6 pitch slides. Remove one first."
  where image is valid, caption has at most 140 characters, and user has fewer than 6 PitchSlides
  then
    append a new PitchSlide with owner user, image, caption trimmed, and uploadedAt
    bind slide to that PitchSlide
    returns slide

removePitchSlide (user: User, slide: PitchSlide) : returns ()
  where slide is not in PitchSlides or its owner is not user
  then
    refuses PHOTO_NOT_FOUND "No such photo."
  where slide is in PitchSlides and its owner is user
  then
    delete slide
    returns
```

## Queries

```queries
_getProfilePhoto (user: User) : optional (image: Image)
  answers the image of the ProfilePhoto whose owner is user
  answers no row when user has no ProfilePhoto, including for an unknown user

_getGallery (user: User) : many (photo: GalleryPhoto, image: Image, caption: String)
  answers each GalleryPhoto whose owner is user with its image and caption
  orders rows by upload order oldest first
  answers no rows when user has no GalleryPhotos

_getPitchSlides (user: User) : many (slide: PitchSlide, image: Image, caption: String)
  answers each PitchSlide whose owner is user with its image and caption
  orders rows by upload order oldest first
  answers no rows when user has no PitchSlides
```
