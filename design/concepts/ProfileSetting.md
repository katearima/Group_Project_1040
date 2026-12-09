# ProfileSetting

## Purpose

Let each person present one profile, as a founder, as a builder, or as both, that others can
discover once it is complete and published. A profile is a self-description that its owner
controls, not a record that other people edit, rate, or annotate.

## Principle

Keti creates a builder profile with her name "Keti A", university MIT, skill "software
engineering", interest "data tools", location "MIT campus" at 42.36, -71.09, and 10 hours a
week of availability. It starts hidden. She publishes it, and it becomes visible. Bumba
creates a profile that is both a founder and a builder. Like Keti, he enters his builder information,
but is barred from publishing his profile until he sets a startup pitch because he is also a founder.
He sets a pitch, "A data tool for solo travelers", and says the skills he needs: "iOS development" and
"machine learning". After that he publishes his profile. Keti, a builder, cannot list needed skills.
Later Keti decides to start something of her own as well: she changes her role to both a founder and a
builder, supplying her pitch "Shared notes for lab groups" in the same step, and her profile stays visible.
A month later she changes her role back to builder. Her pitch is kept but no longer shown or used, so when
she chooses founder again it returns without being typed again.
Later Keti adds the skill "data engineering" with an update; her role, visibility, and lack of a
pitch stay as they were. An update that would empty the skills of her visible profile is refused.

## Types

```types
external User
  The opaque identity of the person who owns a profile.
opaque Entries
  A finite list of text entries, such as skills or interests, exactly as supplied.
Role is FOUNDER or BUILDER or BOTH
  Whether the person is a founder seeking teammates or a builder seeking a startup, or both.
```

## State

```state
a seq of Profiles with
  a unique owner User
  a Role
  a name String
  a university String
  a major String
  a graduationYear Number
  a skills set of String
  an experience String
  an interests set of String
  a location String
  a latitude Number
  a longitude Number
  an availability Number
  an optional startupPitch String
  a neededSkills set of String
  a visible Flag

Rule: A User has at most one Profile. Its owner may change its role at any time, among FOUNDER, BUILDER, and BOTH, in any direction, through setRole.
Rule: Only a Profile whose role is FOUNDER or BOTH can set a startupPitch, and a present startupPitch is nonempty. A Profile that changed to BUILDER keeps the startupPitch it had, but while its role is BUILDER the pitch is hidden: no query answers it.
Rule: neededSkills are the skills a founder is looking for in teammates. Only a Profile whose role is FOUNDER or BOTH can set neededSkills; they are optional and not part of being complete. A Profile that changed to BUILDER keeps them, but while its role is BUILDER every query answers its neededSkills as empty. There are at most 8, each nonempty after trimming, stored exactly as supplied.
Rule: A Profile has at most 15 skills and at most 10 interests.
Rule: Two roles are compatible unless both are BUILDER; FOUNDER with FOUNDER is compatible (co-founders), BOTH is compatible with every role, and BUILDER with BUILDER is not compatible.
Rule: graduationYear is a positive whole number; availability, in hours per week, is a nonnegative number.
Rule: latitude is between -90 and 90 and longitude is between -180 and 180, inclusive, in degrees, even while the Profile is hidden.
Rule: Every skills and interests entry is nonempty after trimming leading and trailing whitespace; entries are stored exactly as supplied, without trimming or removing duplicates.
Rule: Text containing only whitespace counts as empty.
Rule: A Profile is complete when its name and location are nonempty, its skills and its interests each have at least one entry, and, when its role is FOUNDER or BOTH, its startupPitch is present.
Rule: Every visible Profile is complete.
Rule: Profiles are kept in creation order.
Rule: The profile data is invalid when graduationYear is not a positive whole number, latitude or longitude is out of range, availability is negative, any skills or interests entry is empty after trimming, or there are more than 15 skills or more than 10 interests.
Rule: Each action checks and changes a Profile atomically, so concurrent requests cannot create two Profiles for one User or leave a visible Profile incomplete.
```

## Actions

```actions
createProfile (user: User, role: Role, name: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number) : returns (profile: Profile)
  where a Profile with owner user exists
  then
    refuses PROFILE_ALREADY_EXISTS "You already have a profile."
  where no Profile with owner user exists and the profile data is invalid
  then
    refuses INVALID_PROFILE "Graduation year, coordinates, availability, skills, and interests must be valid."
  where no Profile with owner user exists and the profile data is valid
  then
    append a Profile with owner user and the supplied role, name, university, major, graduationYear, skills, experience, interests, location, latitude, longitude, and availability, no startupPitch, no neededSkills, and visible false
    bind profile to that Profile
    returns profile

setStartupPitch (user: User, pitch: String) : returns ()
  where no Profile with owner user exists
  then
    refuses PITCH_PROFILE_NOT_FOUND "Create a profile first."
  where the Profile with owner user has role BUILDER
  then
    refuses PITCH_NOT_FOUNDER "Only founders can have a startup pitch."
  where the Profile with owner user has role FOUNDER or BOTH and pitch is empty
  then
    refuses EMPTY_PITCH "A startup pitch must not be empty."
  where the Profile with owner user has role FOUNDER or BOTH and pitch is not empty
  then
    set that Profile's startupPitch to pitch
    returns

setNeededSkills (user: User, skills: Entries) : returns ()
  where no Profile with owner user exists
  then
    refuses NEEDS_PROFILE_NOT_FOUND "Create a profile first."
  where the Profile with owner user has role BUILDER
  then
    refuses NEEDS_NOT_FOUNDER "Only founders can list the skills they need."
  where the Profile with owner user has role FOUNDER or BOTH and skills has more than 8 entries or an entry that is empty after trimming
  then
    refuses INVALID_NEEDED_SKILLS "List at most 8 needed skills, none of them empty."
  where the Profile with owner user has role FOUNDER or BOTH and skills has at most 8 entries, none empty after trimming
  then
    set that Profile's neededSkills to skills
    keep its other fields and visible unchanged
    returns

updateProfile (user: User, name: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number) : returns ()
  where no Profile with owner user exists
  then
    refuses UPDATE_PROFILE_NOT_FOUND "Create a profile first."
  where a Profile with owner user exists and the supplied profile data is invalid
  then
    refuses INVALID_PROFILE_UPDATE "Graduation year, coordinates, availability, skills, and interests must be valid."
  where a Profile with owner user exists, the supplied profile data is valid, the Profile is visible, and the Profile with the supplied fields would not be complete
  then
    refuses UPDATE_WOULD_UNPUBLISH "A visible profile must stay complete; hide it before removing required details."
  where a Profile with owner user exists, the supplied profile data is valid, and the Profile is hidden or would stay complete
  then
    replace that Profile's name, university, major, graduationYear, skills, experience, interests, location, latitude, longitude, and availability with the supplied values
    keep its owner, role, startupPitch, neededSkills, and visible unchanged
    returns

publishProfile (user: User) : returns ()
  where no Profile with owner user exists
  then
    refuses PUBLISH_PROFILE_NOT_FOUND "Create a profile first."
  where the Profile with owner user is not complete
  then
    refuses PROFILE_INCOMPLETE "Add a name, location, at least one skill and interest, and, for founders, a startup pitch before publishing."
  where the Profile with owner user is complete
  then
    set that Profile's visible to true
    returns

setRole (user: User, role: Role, pitch: String) : returns ()
  where no Profile with owner user exists
  then
    refuses ROLE_PROFILE_NOT_FOUND "Create a profile first."
  where a Profile with owner user exists and role is not FOUNDER, BUILDER, or BOTH
  then
    refuses INVALID_ROLE "Choose founder, builder, or both."
  where role is FOUNDER or BOTH, the Profile with owner user is visible, has no startupPitch, and pitch is empty
  then
    refuses ROLE_PITCH_REQUIRED "Add a startup pitch to become a founder as well."
  where role is FOUNDER or BOTH and pitch is not empty
  then
    set that Profile's role to role and its startupPitch to pitch
    keep its neededSkills, other fields, and visible unchanged
    returns
  where role is FOUNDER or BOTH, pitch is empty, and the Profile with owner user has a startupPitch or is hidden
  then
    set that Profile's role to role
    keep its startupPitch, neededSkills, other fields, and visible unchanged
    returns
  where role is BUILDER
  then
    set that Profile's role to BUILDER
    keep its startupPitch, neededSkills, other fields, and visible unchanged; pitch is not used
    returns

hideProfile (user: User) : returns ()
  where no Profile with owner user is visible
  then
    refuses PROFILE_NOT_VISIBLE "You do not have a visible profile."
  where the Profile with owner user is visible
  then
    set that Profile's visible to false
    returns
```

## Queries

```queries
_getProfile (user: User) : optional (profile: Profile, role: Role, name: String, displayName: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number, startupPitch?: String, neededSkills: Entries, visible: Flag)
  answers the Profile whose owner is user, with all its fields, and displayName: the name's first word followed by the first letter of its last word and a period (the whole name when it is one word)
  answers no row when user has no Profile, including for an unknown user
  answers no startupPitch and empty neededSkills while the Profile's role is BUILDER

_getVisibleProfiles () : many (profile: Profile, owner: User)
  answers each visible Profile with its owner
  answers no rows when no Profile is visible
  orders rows by Profile creation order, oldest first

_recommendationData (user: User) : optional (role: Role, visible: Flag, skills: Entries, neededSkills: Entries, interests: Entries, university: String, latitude: Number, longitude: Number, availability: Number)
  answers the role, visibility, and recommendation data of the Profile whose owner is user
  answers empty neededSkills while that Profile's role is BUILDER
  answers no row when user has no Profile, including for an unknown user

_visibleCandidates (user: User) : many (candidate: User, skills: Entries, neededSkills: Entries, interests: Entries, university: String, latitude: Number, longitude: Number, availability: Number)
  answers the owner and recommendation data of each visible Profile, other than user's own, whose role is compatible with the role of user's Profile
  answers empty neededSkills for a candidate whose role is BUILDER
  answers no rows when user has no Profile, including for an unknown user, or when no such Profile is visible
  orders rows by Profile creation order, oldest first

_incompatibleCandidates (user: User) : many (candidate: User)
  answers the owner of each Profile, visible or hidden, other than user's own, whose role is not compatible with the role of user's Profile
  answers no rows when user has no Profile, including for an unknown user, or when no such Profile exists
  orders rows by Profile creation order, oldest first
```
