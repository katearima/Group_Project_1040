<!-- Generated from the Application assembly. Do not edit. -->
<!-- Manifest producer: @mit-sdg/sync-engine@1.1.0; concept specification: sync-engine.concept-specification@1; renderer: @mit-sdg/sync-engine@1.1.0. -->

# Application — assembled read-back

_Assembled by sync-engine from registered concepts and composition. Edit the concept_
_specifications and composition source, then regenerate this file._

## Concepts

### Authenticating

Defined in [Authenticating](../design/concepts/Authenticating.md), line 1.

#### Actions

- `register(username: String, password: String) : returns (account: Account)`
  - Refuses `INVALID_USERNAME`: A username must contain 3 to 32 letters, numbers, underscores, or hyphens.
  - Refuses `WEAK_PASSWORD`: A password must contain 8 to 128 characters.
  - Refuses `USERNAME_TAKEN`: That username is already registered.
- `authenticate(username: String, password: String) : returns (account: Account)`
  - Refuses `INVALID_CREDENTIALS`: The username or password is incorrect.
- `changePassword(username: String, currentPassword: String, newPassword: String) : returns (account: Account)`
  - Refuses `WEAK_PASSWORD`: A password must contain 8 to 128 characters.
  - Refuses `INVALID_CREDENTIALS`: The username or password is incorrect.
- `unregister(username: String, password: String) : returns (account: Account)`
  - Refuses `INVALID_CREDENTIALS`: The username or password is incorrect.

#### Queries

- `_registered(username: String) : one (registered: Flag)`

#### Instances

- `Authenticating` — instance of `Authenticating` — [Application types and instances](../design/types.md), line 10.

### Chatting

Defined in [Chatting](../design/concepts/Chatting.md), line 1.

#### Actions

- `createConversation(firstUser: User, secondUser: User) : returns (conversation: Conversation)`
  - Refuses `CONVERSATION_WITH_SELF`: You cannot start a conversation with yourself.
  - Refuses `CONVERSATION_EXISTS`: You already have a conversation with this person.
- `sendMessage(conversation: Conversation, sender: User, content: String, sentAt: DateTime) : returns (message: Message)`
  - Refuses `CONVERSATION_NOT_FOUND`: No such conversation.
  - Refuses `CONVERSATION_CLOSED`: This conversation is closed; you can no longer send messages.
  - Refuses `EMPTY_MESSAGE`: A message must not be empty.
- `closeConversation(conversation: Conversation) : returns ()`
  - Refuses `CLOSE_TARGET_NOT_FOUND`: No such conversation.
  - Refuses `CONVERSATION_ALREADY_CLOSED`: This conversation is already closed.

#### Queries

- `_getConversations(user: User) : many (conversation: Conversation, other: User, status: ConversationStatus)`
- `_getMessages(user: User, conversation: Conversation) : many (message: Message, sender: User, content: String, sentAt: DateTime)`
- `_conversationBetween(user: User, other: User) : optional (conversation: Conversation, status: ConversationStatus)`
- `_isParticipant(conversation: Conversation, user: User) : one (participant: Flag)`
- `_otherParticipant(conversation: Conversation, user: User) : optional (other: User)`

#### Instances

- `Chatting` — instance of `Chatting` — [Application types and instances](../design/types.md), line 27.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 28.

### Introducing

Defined in [Introducing](../design/concepts/Introducing.md), line 1.

#### Actions

- `setIntroduction(user: User, pronouns: String, languages: Entries, linkedin: String, github: String, website: String, prompts: PromptAnswers, favorites: FavoriteAnswers, commitment: Commitment, start: StartTime, stage: Stage, workMode: WorkMode, compensation: Compensation) : returns ()`
  - Refuses `INVALID_INTRODUCTION`: Check your introduction: links must be https, prompts and favorites can't repeat, and answers must fit.
- `setPitchDetails(user: User, problem: String, solution: String, traction: String, teamSize: Number, rolesOpen: Entries, deckLink: String) : returns ()`
  - Refuses `INVALID_PITCH_DETAILS`: Check your pitch: each answer must fit, list at most 4 roles, and the deck link must be https.

#### Queries

- `_getIntroduction(user: User) : optional (pronouns: String, languages: Entries, linkedin: String, github: String, website: String, prompts: PromptAnswers, favorites: FavoriteAnswers, commitment: Commitment, start: StartTime, stage: Stage, workMode: WorkMode, compensation: Compensation, problem: String, solution: String, traction: String, teamSize: Number, rolesOpen: Entries, deckLink: String)`

#### Instances

- `Introducing` — instance of `Introducing` — [Application types and instances](../design/types.md), line 36.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 37.

### MutualMatching

Defined in [MutualMatching](../design/concepts/MutualMatching.md), line 1.

#### Actions

- `showInterest(from: User, to: User, note: String) : returns (matched: Flag)`
  - Refuses `INTEREST_IN_SELF`: You cannot show interest in yourself.
  - Refuses `INTEREST_NOTE_TOO_LONG`: A note can be at most 200 characters.
  - Refuses `INTEREST_ALREADY_MATCHED`: You are already matched with this person.
  - Refuses `INTEREST_ALREADY_DECIDED`: You have already decided about this person.
- `pass(from: User, to: User) : returns ()`
  - Refuses `PASS_ON_SELF`: You cannot pass on yourself.
  - Refuses `PASS_ALREADY_MATCHED`: You are matched with this person; unmatch instead.
  - Refuses `PASS_AFTER_INTEREST`: You have already shown interest in this person.
- `unmatch(user: User, other: User) : returns ()`
  - Refuses `NOT_MATCHED`: You do not have an active match with this person.

#### Queries

- `_getInterestedInYou(user: User) : many (from: User, note: String)`
- `_getMatches(user: User) : many (other: User)`
- `_decision(from: User, to: User) : optional (status: DecisionStatus)`

#### Instances

- `MutualMatching` — instance of `MutualMatching` — [Application types and instances](../design/types.md), line 15.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 16.

### Notifying

Defined in [Notifying](../design/concepts/Notifying.md), line 1.

#### Actions

- `notify(recipient: User, actor: User, message: String, preview: String, link: String, createdAt: DateTime) : returns (notification: Notification)`
  - Refuses `EMPTY_MESSAGE`: A notification message must not be empty.
- `markAsRead(user: User, notification: Notification) : returns (notification: Notification)`
  - Refuses `READ_TARGET_NOT_FOUND`: No such notification.
  - Refuses `READ_TARGET_DISMISSED`: This notification has been dismissed.
- `dismissNotification(user: User, notification: Notification) : returns (notification: Notification)`
  - Refuses `DISMISS_TARGET_NOT_FOUND`: No such notification.

#### Queries

- `_getNotifications(user: User) : many (notification: Notification, actor: User, message: String, preview: String, link: String, createdAt: DateTime, status: NotificationStatus)`
- `_getUnreadNotifications(user: User) : many (notification: Notification, actor: User, message: String, preview: String, link: String, createdAt: DateTime)`

#### Instances

- `Notifying` — instance of `Notifying` — [Application types and instances](../design/types.md), line 18.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 19.

### Picturing

Defined in [Picturing](../design/concepts/Picturing.md), line 1.

#### Actions

- `setProfilePhoto(user: User, image: Image, uploadedAt: DateTime) : returns ()`
  - Refuses `INVALID_IMAGE`: Choose a JPEG, PNG, or WebP image under 350 KB.
- `removeProfilePhoto(user: User) : returns ()`
  - Refuses `NO_PROFILE_PHOTO`: You have no profile photo.
- `addGalleryPhoto(user: User, image: Image, caption: String, uploadedAt: DateTime) : returns (photo: GalleryPhoto)`
  - Refuses `INVALID_IMAGE`: Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters.
  - Refuses `GALLERY_FULL`: You can have up to 4 gallery photos. Remove one first.
- `removeGalleryPhoto(user: User, photo: GalleryPhoto) : returns ()`
  - Refuses `PHOTO_NOT_FOUND`: No such photo.
- `addPitchSlide(user: User, image: Image, caption: String, uploadedAt: DateTime) : returns (slide: PitchSlide)`
  - Refuses `INVALID_IMAGE`: Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters.
  - Refuses `PITCH_FULL`: You can have up to 6 pitch slides. Remove one first.
- `removePitchSlide(user: User, slide: PitchSlide) : returns ()`
  - Refuses `PHOTO_NOT_FOUND`: No such photo.

#### Queries

- `_getProfilePhoto(user: User) : optional (image: Image)`
- `_getGallery(user: User) : many (photo: GalleryPhoto, image: Image, caption: String)`
- `_getPitchSlides(user: User) : many (slide: PitchSlide, image: Image, caption: String)`

#### Instances

- `Picturing` — instance of `Picturing` — [Application types and instances](../design/types.md), line 33.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 34.

### Portraying

Defined in [Portraying](../design/concepts/Portraying.md), line 1.

#### Actions

- `setPortrait(user: User, figure: PortraitFigure, color: PortraitColor) : returns ()`
  - Refuses `INVALID_PORTRAIT`: Choose a figure and a color from the picker.

#### Queries

- `_getPortrait(user: User) : optional (figure: PortraitFigure, color: PortraitColor)`

#### Instances

- `Portraying` — instance of `Portraying` — [Application types and instances](../design/types.md), line 30.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 31.

### ProfileSetting

Defined in [ProfileSetting](../design/concepts/ProfileSetting.md), line 1.

#### Actions

- `createProfile(user: User, role: Role, name: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number) : returns (profile: Profile)`
  - Refuses `PROFILE_ALREADY_EXISTS`: You already have a profile.
  - Refuses `INVALID_PROFILE`: Graduation year, coordinates, availability, skills, and interests must be valid.
- `setStartupPitch(user: User, pitch: String) : returns ()`
  - Refuses `PITCH_PROFILE_NOT_FOUND`: Create a profile first.
  - Refuses `PITCH_NOT_FOUNDER`: Only founders can have a startup pitch.
  - Refuses `EMPTY_PITCH`: A startup pitch must not be empty.
- `setNeededSkills(user: User, skills: Entries) : returns ()`
  - Refuses `NEEDS_PROFILE_NOT_FOUND`: Create a profile first.
  - Refuses `NEEDS_NOT_FOUNDER`: Only founders can list the skills they need.
  - Refuses `INVALID_NEEDED_SKILLS`: List at most 8 needed skills, none of them empty.
- `updateProfile(user: User, name: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number) : returns ()`
  - Refuses `UPDATE_PROFILE_NOT_FOUND`: Create a profile first.
  - Refuses `INVALID_PROFILE_UPDATE`: Graduation year, coordinates, availability, skills, and interests must be valid.
  - Refuses `UPDATE_WOULD_UNPUBLISH`: A visible profile must stay complete; hide it before removing required details.
- `publishProfile(user: User) : returns ()`
  - Refuses `PUBLISH_PROFILE_NOT_FOUND`: Create a profile first.
  - Refuses `PROFILE_INCOMPLETE`: Add a name, location, at least one skill and interest, and, for founders, a startup pitch before publishing.
- `setRole(user: User, role: Role, pitch: String) : returns ()`
  - Refuses `ROLE_PROFILE_NOT_FOUND`: Create a profile first.
  - Refuses `INVALID_ROLE`: Choose founder, builder, or both.
  - Refuses `ROLE_PITCH_REQUIRED`: Add a startup pitch to become a founder as well.
- `hideProfile(user: User) : returns ()`
  - Refuses `PROFILE_NOT_VISIBLE`: You do not have a visible profile.

#### Queries

- `_getProfile(user: User) : optional (profile: Profile, role: Role, name: String, displayName: String, university: String, major: String, graduationYear: Number, skills: Entries, experience: String, interests: Entries, location: String, latitude: Number, longitude: Number, availability: Number, startupPitch?: String, neededSkills: Entries, visible: Flag)`
- `_getVisibleProfiles() : many (profile: Profile, owner: User)`
- `_recommendationData(user: User) : optional (role: Role, visible: Flag, skills: Entries, neededSkills: Entries, interests: Entries, university: String, latitude: Number, longitude: Number, availability: Number)`
- `_visibleCandidates(user: User) : many (candidate: User, skills: Entries, neededSkills: Entries, interests: Entries, university: String, latitude: Number, longitude: Number, availability: Number)`
- `_incompatibleCandidates(user: User) : many (candidate: User)`

#### Instances

- `ProfileSetting` — instance of `ProfileSetting` — [Application types and instances](../design/types.md), line 21.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 22.

### Recommending

Defined in [Recommending](../design/concepts/Recommending.md), line 1.

#### Actions

- `setPreferences(user: User, skills: Entries, interests: Entries, universities: Entries, distance?: Number, availability?: Number) : returns ()`
  - Refuses `INVALID_PREFERENCES`: Preferred distance and availability must be nonnegative, and preferred entries must not be empty.
- `refreshRecommendation(viewer: User, candidate: User, viewerSkills: Entries, viewerNeededSkills: Entries, viewerInterests: Entries, viewerUniversity: String, viewerLatitude: Number, viewerLongitude: Number, viewerAvailability: Number, candidateSkills: Entries, candidateNeededSkills: Entries, candidateInterests: Entries, candidateUniversity: String, candidateLatitude: Number, candidateLongitude: Number, candidateAvailability: Number) : returns (score: Number)`
  - Refuses `SELF_RECOMMENDATION`: A person cannot be recommended to themselves.
  - Refuses `INVALID_RECOMMENDATION_DATA`: Recommendation data must have nonempty entries, valid coordinates, and nonnegative availability.
- `seeLater(viewer: User, candidate: User) : returns ()`
  - Refuses `NOT_IN_FEED`: This person is not in your current feed.
- `returnToFeed(viewer: User, candidate: User) : returns ()`
  - Refuses `NOT_SAVED`: This person is not in your saved list.
- `markPassed(viewer: User, candidate: User) : returns ()`
  - Refuses `PASS_RECOMMENDATION_NOT_FOUND`: There is no recommendation of this person.
- `markInterested(viewer: User, candidate: User) : returns ()`
  - Refuses `INTEREST_RECOMMENDATION_NOT_FOUND`: There is no recommendation of this person.
  - Refuses `RECOMMENDATION_ALREADY_DECIDED`: You have already decided about this recommendation.
- `startNewSession(viewer: User) : returns ()`
- `deactivateRecommendation(viewer: User, candidate: User) : returns ()`
  - Refuses `DEACTIVATE_RECOMMENDATION_NOT_FOUND`: There is no recommendation of this person.

#### Queries

- `_getFeed(viewer: User) : many (candidate: User, score: Number)`
- `_getSeeLater(viewer: User) : many (candidate: User, score: Number)`
- `_getPreferences(user: User) : optional (skills: Entries, interests: Entries, universities: Entries, distance?: Number, availability?: Number)`
- `_recommendation(viewer: User, candidate: User) : optional (score: Number, status: RecommendationStatus, eligible: Flag)`

#### Instances

- `Recommending` — instance of `Recommending` — [Application types and instances](../design/types.md), line 24.
  - `User` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 25.

### Sessioning

Defined in [Sessioning](../design/concepts/Sessioning.md), line 1.

#### Actions

- `start(subject: Subject, lifetime: Number, now: DateTime) : returns (session: Session, expiresAt: DateTime)`
  - Refuses `INVALID_SESSION_LIFETIME`: A session lifetime must be a positive number of milliseconds.
- `current(session: Session, now: DateTime) : returns (subject: Subject)`
  - Refuses `UNKNOWN_SESSION`: This session is not active.
- `end(session: Session, now: DateTime) : returns (ended: Flag)`
  - Refuses `UNKNOWN_SESSION`: This session is not active.

#### Queries

- `_active(session: Session, now: DateTime) : optional (subject: Subject, expiresAt: DateTime)`

#### Instances

- `Sessioning` — instance of `Sessioning` — [Application types and instances](../design/types.md), line 12.
  - `Subject` is `Authenticating.Account` — [Application types and instances](../design/types.md), line 13.

## Computations

- `conversationLink(conversation: Chatting.Conversation) : String` — [Chatting](../design/compositions/Chatting.md), line 52.
- `currentInstant() : DateTime` — [Application types and instances](../design/types.md), line 47.
- `matchesLink(user: Authenticating.Account) : String` — [Matching](../design/compositions/Matching.md), line 87.
- `messagePreview(content: String) : String` — [Chatting](../design/compositions/Chatting.md), line 54.
- `numberSupplied(value?: Number) : Flag` — [Recommendations](../design/compositions/Recommendations.md), line 47.
- `profileLink(user: Authenticating.Account) : String` — [Matching](../design/compositions/Matching.md), line 85.
- `sessionLifetime() : Number` — [Accounts](../design/compositions/Accounts.md), line 12.

## Formers

_Formers name result shapes evaluated when asked. The source former owns_
_the authored explanation; this section records the generated shape._

### the conversations of (user)

```former
Former "the conversations of (user)" — inputs (user); bindings (conversation, other, status); promises exactly one record — forms:
  each Chatting._getConversations (user) has (conversation, other, status)
    form a record of
      conversation
      other
      status
```

### the feed of (viewer)

```former
Former "the feed of (viewer)" — inputs (viewer); bindings (candidate, score); promises exactly one record — forms:
  each Recommending._getFeed (viewer) has (candidate, score)
    form a record of
      score
      user: candidate
```

### the gallery photos of (user)

```former
Former "the gallery photos of (user)" — inputs (user); bindings (photo, image, caption); promises exactly one record — forms:
  each Picturing._getGallery (user) has (caption, image, photo)
    form a record of
      caption
      image
      photo
```

### the matches of (user)

```former
Former "the matches of (user)" — inputs (user); bindings (other); promises exactly one record — forms:
  each MutualMatching._getMatches (user) has (other)
    form a record of
      user: other
```

### the messages of (conversation) as read by (user)

```former
Former "the messages of (conversation) as read by (user)" — inputs (user, conversation); bindings (message, sender, content, sentAt); promises exactly one record — forms:
  each Chatting._getMessages (conversation, user) has (content, message, sender, sentAt)
    form a record of
      content
      message
      sender
      sentAt
```

### the notifications of (user)

```former
Former "the notifications of (user)" — inputs (user); bindings (notification, actor, message, preview, link, createdAt, status); promises exactly one record — forms:
  each Notifying._getNotifications (user) has (actor, createdAt, link, message, notification, preview, status)
    form a record of
      actor
      createdAt
      link
      message
      notification
      preview
      status
```

### the pitch slides of (user)

```former
Former "the pitch slides of (user)" — inputs (user); bindings (slide, image, caption); promises exactly one record — forms:
  each Picturing._getPitchSlides (user) has (caption, image, slide)
    form a record of
      caption
      image
      slide
```

### the saved candidates of (viewer)

```former
Former "the saved candidates of (viewer)" — inputs (viewer); bindings (candidate, score); promises exactly one record — forms:
  each Recommending._getSeeLater (viewer) has (candidate, score)
    form a record of
      score
      user: candidate
```

### the unread notifications of (user)

```former
Former "the unread notifications of (user)" — inputs (user); bindings (notification, actor, message, preview, link, createdAt); promises exactly one record — forms:
  each Notifying._getUnreadNotifications (user) has (actor, createdAt, link, message, notification, preview)
    form a record of
      actor
      createdAt
      link
      message
      notification
      preview
```

### the users interested in (user)

```former
Former "the users interested in (user)" — inputs (user); bindings (from, note); promises exactly one record — forms:
  each MutualMatching._getInterestedInYou (user) has (from, note)
    where no ProfileSetting._incompatibleCandidates (user) has (candidate: from)
    form a record of
      note
      user: from
```

## Reactions

### About.Reads.Mine

Authored path: `About.Reads.Mine`.
- Covered by [About](../design/compositions/About.md), line 41.
- Covered by [About](../design/compositions/About.md), line 51.

```reaction
when RequestBoundary.request (path: "/about/mine", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### About.Reads.Mine:has-introduction#2

Authored path: `About.Reads.Mine`.
- Covered by [About](../design/compositions/About.md), line 41.
- Covered by [About](../design/compositions/About.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.Mine
where
  Introducing._getIntroduction (user) has (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
  earlier, RequestBoundary.request (path: "/about/mine", requestId, session)
then
  RequestBoundary.respond (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, requestId, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
```

### About.Reads.Mine:no-introduction#2

Authored path: `About.Reads.Mine`.
- Covered by [About](../design/compositions/About.md), line 41.
- Covered by [About](../design/compositions/About.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.Mine
where
  no Introducing._getIntroduction (user)
  earlier, RequestBoundary.request (path: "/about/mine", requestId, session)
then
  RequestBoundary.respond (error: "NO_INTRODUCTION", requestId)
```

### About.Reads.View

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when RequestBoundary.request (other, path: "/about/view", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### About.Reads.View:hidden-profile#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: false)
  no MutualMatching._getMatches (user) has (other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### About.Reads.View:matched-hidden-with-introduction#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  MutualMatching._getMatches (user) has (other)
  ProfileSetting._getProfile (user: other) has (visible: false)
  Introducing._getIntroduction (user: other) has (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
then
  RequestBoundary.respond (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, requestId, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
```

### About.Reads.View:matched-hidden-without-introduction#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  MutualMatching._getMatches (user) has (other)
  ProfileSetting._getProfile (user: other) has (visible: false)
  no Introducing._getIntroduction (user: other)
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
then
  RequestBoundary.respond (error: "NO_INTRODUCTION", requestId)
```

### About.Reads.View:no-profile#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
  no ProfileSetting._getProfile (user: other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### About.Reads.View:visible-with-introduction#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: true)
  Introducing._getIntroduction (user: other) has (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
then
  RequestBoundary.respond (commitment, compensation, deckLink, favorites, github, languages, linkedin, problem, prompts, pronouns, requestId, rolesOpen, solution, stage, start, teamSize, traction, website, workMode)
```

### About.Reads.View:visible-without-introduction#2

Authored path: `About.Reads.View`.
- Covered by [About](../design/compositions/About.md), line 43.
- Covered by [About](../design/compositions/About.md), line 52.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/about/view", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: true)
  no Introducing._getIntroduction (user: other)
then
  RequestBoundary.respond (error: "NO_INTRODUCTION", requestId)
```

### About.Requests.Set

Authored path: `About.Requests.Set`.
- Covered by [About](../design/compositions/About.md), line 12.
- Covered by [About](../design/compositions/About.md), line 20.

```reaction
when RequestBoundary.request (commitment, compensation, favorites, github, languages, linkedin, path: "/about/set", prompts, pronouns, requestId, session, stage, start, website, workMode)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### About.Requests.Set#2

Authored path: `About.Requests.Set`.
- Covered by [About](../design/compositions/About.md), line 12.
- Covered by [About](../design/compositions/About.md), line 20.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Requests.Set
where
  earlier, RequestBoundary.request (commitment, compensation, favorites, github, languages, linkedin, path: "/about/set", prompts, pronouns, requestId, session, stage, start, website, workMode)
then
  Introducing.setIntroduction (commitment, compensation, favorites, github, languages, linkedin, prompts, pronouns, stage, start, user, website, workMode)
```

### About.Requests.Set#3

Authored path: `About.Requests.Set`.
- Covered by [About](../design/compositions/About.md), line 12.
- Covered by [About](../design/compositions/About.md), line 20.

```reaction
when Introducing.setIntroduction (commitment, compensation, favorites, github, languages, linkedin, prompts, pronouns, stage, start, user, website, workMode), asked by About.Requests.Set#2
where
  earlier, RequestBoundary.request (commitment, compensation, favorites, github, languages, linkedin, path: "/about/set", prompts, pronouns, requestId, session, stage, start, website, workMode)
then
  RequestBoundary.respond (requestId, saved: true)
```

### About.Requests.SetPitch

Authored path: `About.Requests.SetPitch`.
- Covered by [About](../design/compositions/About.md), line 26.
- Covered by [About](../design/compositions/About.md), line 36.

```reaction
when RequestBoundary.request (deckLink, path: "/about/set-pitch", problem, requestId, rolesOpen, session, solution, teamSize, traction)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### About.Requests.SetPitch:builder#2

Authored path: `About.Requests.SetPitch`.
- Covered by [About](../design/compositions/About.md), line 26.
- Covered by [About](../design/compositions/About.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Requests.SetPitch
where
  ProfileSetting._getProfile (user) has (role: "BUILDER")
  earlier, RequestBoundary.request (deckLink, path: "/about/set-pitch", problem, requestId, rolesOpen, session, solution, teamSize, traction)
then
  RequestBoundary.respond (error: "PITCH_DETAILS_NOT_FOUNDER", requestId)
```

### About.Requests.SetPitch:founder#2

Authored path: `About.Requests.SetPitch`.
- Covered by [About](../design/compositions/About.md), line 26.
- Covered by [About](../design/compositions/About.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Requests.SetPitch
where
  ProfileSetting._getProfile (user) has (role)
  role is among ["FOUNDER", "BOTH"]
  earlier, RequestBoundary.request (deckLink, path: "/about/set-pitch", problem, requestId, rolesOpen, session, solution, teamSize, traction)
then
  Introducing.setPitchDetails (deckLink, problem, rolesOpen, solution, teamSize, traction, user)
```

### About.Requests.SetPitch:founder#3

Authored path: `About.Requests.SetPitch`.
- Covered by [About](../design/compositions/About.md), line 26.
- Covered by [About](../design/compositions/About.md), line 36.

```reaction
when Introducing.setPitchDetails (deckLink, problem, rolesOpen, solution, teamSize, traction, user), asked by About.Requests.SetPitch:founder#2
where
  earlier, RequestBoundary.request (deckLink, path: "/about/set-pitch", problem, requestId, rolesOpen, session, solution, teamSize, traction)
then
  RequestBoundary.respond (requestId, saved: true)
```

### About.Requests.SetPitch:no-profile#2

Authored path: `About.Requests.SetPitch`.
- Covered by [About](../design/compositions/About.md), line 26.
- Covered by [About](../design/compositions/About.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by About.Requests.SetPitch
where
  no ProfileSetting._getProfile (user)
  earlier, RequestBoundary.request (deckLink, path: "/about/set-pitch", problem, requestId, rolesOpen, session, solution, teamSize, traction)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Accounts.Sessions.Register

Authored path: `Accounts.Sessions.Register`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 18.
- Covered by [Accounts](../design/compositions/Accounts.md), line 29.

```reaction
when RequestBoundary.request (password, path: "/accounts/register", requestId, username)
then
  Authenticating.register (password, username)
```

### Accounts.Sessions.Register#2

Authored path: `Accounts.Sessions.Register`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 18.
- Covered by [Accounts](../design/compositions/Accounts.md), line 29.

```reaction
when Authenticating.register (password, username, account), asked by Accounts.Sessions.Register
where
  time is the current flow's instant
  lifetime is sessionLifetime
then
  Sessioning.start (lifetime, now: time, subject: account)
```

### Accounts.Sessions.Register#3

Authored path: `Accounts.Sessions.Register`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 18.
- Covered by [Accounts](../design/compositions/Accounts.md), line 29.

```reaction
when Sessioning.start (lifetime, now: time, subject: account, expiresAt, session), asked by Accounts.Sessions.Register#2
where
  earlier, RequestBoundary.request (password, path: "/accounts/register", requestId, username)
then
  RequestBoundary.respond (account, expiresAt, requestId, session)
```

### Accounts.Sessions.SignIn

Authored path: `Accounts.Sessions.SignIn`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 34.
- Covered by [Accounts](../design/compositions/Accounts.md), line 44.

```reaction
when RequestBoundary.request (password, path: "/accounts/sign-in", requestId, username)
then
  Authenticating.authenticate (password, username)
```

### Accounts.Sessions.SignIn#2

Authored path: `Accounts.Sessions.SignIn`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 34.
- Covered by [Accounts](../design/compositions/Accounts.md), line 44.

```reaction
when Authenticating.authenticate (password, username, account), asked by Accounts.Sessions.SignIn
where
  time is the current flow's instant
  lifetime is sessionLifetime
then
  Sessioning.start (lifetime, now: time, subject: account)
```

### Accounts.Sessions.SignIn#3

Authored path: `Accounts.Sessions.SignIn`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 34.
- Covered by [Accounts](../design/compositions/Accounts.md), line 44.

```reaction
when Sessioning.start (lifetime, now: time, subject: account, expiresAt, session), asked by Accounts.Sessions.SignIn#2
where
  earlier, RequestBoundary.request (password, path: "/accounts/sign-in", requestId, username)
then
  RequestBoundary.respond (account, expiresAt, requestId, session)
```

### Accounts.Sessions.SignOut

Authored path: `Accounts.Sessions.SignOut`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 49.
- Covered by [Accounts](../design/compositions/Accounts.md), line 57.

```reaction
when RequestBoundary.request (path: "/accounts/sign-out", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.end (now: time, session)
```

### Accounts.Sessions.SignOut#2

Authored path: `Accounts.Sessions.SignOut`.
- Covered by [Accounts](../design/compositions/Accounts.md), line 49.
- Covered by [Accounts](../design/compositions/Accounts.md), line 57.

```reaction
when Sessioning.end (now: time, session, ended), asked by Accounts.Sessions.SignOut
where
  earlier, RequestBoundary.request (path: "/accounts/sign-out", requestId, session)
then
  RequestBoundary.respond (ended, requestId)
```

### Chatting.Reacting.CloseOnUnmatch

Authored path: `Chatting.Reacting.CloseOnUnmatch`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 28.

```reaction
when MutualMatching.unmatch (other, user)
where
  Chatting._conversationBetween (other, user) has (conversation, status: "OPEN")
then
  Chatting.closeConversation (conversation)
```

### Chatting.Reacting.NotifyOnMessage

Authored path: `Chatting.Reacting.NotifyOnMessage`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 40.

```reaction
when Chatting.sendMessage (content, conversation, sender, sentAt)
where
  Chatting._otherParticipant (conversation, user: sender) has (other: recipient)
  link is conversationLink (conversation)
  preview is messagePreview (content)
then
  Notifying.notify (actor: sender, createdAt: sentAt, link, message: "You have a new message!", preview, recipient)
```

### Chatting.Reacting.OpenOnMatch

Authored path: `Chatting.Reacting.OpenOnMatch`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 16.

```reaction
when MutualMatching.showInterest (from, to, matched)
where
  matched is among [true]
then
  Chatting.createConversation (firstUser: from, secondUser: to)
```

### Chatting.Reads.Conversations

Authored path: `Chatting.Reads.Conversations`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 60.
- Covered by [Chatting](../design/compositions/Chatting.md), line 67.

```reaction
when RequestBoundary.request (path: "/chats/list", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Chatting.Reads.Conversations#2

Authored path: `Chatting.Reads.Conversations`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 60.
- Covered by [Chatting](../design/compositions/Chatting.md), line 67.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Chatting.Reads.Conversations
where
  earlier, RequestBoundary.request (path: "/chats/list", requestId, session)
then
  RequestBoundary.respond (conversations: former "the conversations of (user)" with (user), requestId)
```

### Chatting.Reads.Messages

Authored path: `Chatting.Reads.Messages`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 72.
- Covered by [Chatting](../design/compositions/Chatting.md), line 81.

```reaction
when RequestBoundary.request (conversation, path: "/chats/messages", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Chatting.Reads.Messages:not-a-participant#2

Authored path: `Chatting.Reads.Messages`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 72.
- Covered by [Chatting](../design/compositions/Chatting.md), line 81.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Chatting.Reads.Messages
where
  earlier, RequestBoundary.request (conversation, path: "/chats/messages", requestId, session)
  Chatting._isParticipant (conversation, user) has (participant: false)
then
  RequestBoundary.respond (error: "CONVERSATION_NOT_FOUND", requestId)
```

### Chatting.Reads.Messages:participant#2

Authored path: `Chatting.Reads.Messages`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 72.
- Covered by [Chatting](../design/compositions/Chatting.md), line 81.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Chatting.Reads.Messages
where
  earlier, RequestBoundary.request (conversation, path: "/chats/messages", requestId, session)
  Chatting._isParticipant (conversation, user) has (participant: true)
  Chatting._otherParticipant (conversation, user) has (other)
  Chatting._conversationBetween (other, user) has (conversation, status)
then
  RequestBoundary.respond (messages: former "the messages of (conversation) as read by (user)" with (conversation, user), other, requestId, status)
```

### Chatting.Requests.Send

Authored path: `Chatting.Requests.Send`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 86.
- Covered by [Chatting](../design/compositions/Chatting.md), line 99.

```reaction
when RequestBoundary.request (content, conversation, path: "/chats/send", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Chatting.Requests.Send#2

Authored path: `Chatting.Requests.Send`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 86.
- Covered by [Chatting](../design/compositions/Chatting.md), line 99.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Chatting.Requests.Send
where
  earlier, RequestBoundary.request (content, conversation, path: "/chats/send", requestId, session)
then
  Chatting.sendMessage (content, conversation, sender: user, sentAt: time)
```

### Chatting.Requests.Send#3

Authored path: `Chatting.Requests.Send`.
- Covered by [Chatting](../design/compositions/Chatting.md), line 86.
- Covered by [Chatting](../design/compositions/Chatting.md), line 99.

```reaction
when Chatting.sendMessage (content, conversation, sender: user, sentAt: time, message), asked by Chatting.Requests.Send#2
where
  earlier, RequestBoundary.request (content, conversation, path: "/chats/send", requestId, session)
then
  RequestBoundary.respond (message, requestId)
```

### DeliverFaultToAsker

```reaction
when any action is faulted, not asked by DeliverFaultToAsker
where
  earlier, RequestBoundary.request (requestId)
then
  RequestBoundary.respondFramework (error: "INTERNAL_ERROR", requestId)
```

### DeliverRefusalToAsker

```reaction
when any action is refused (message), except RequestBoundary
where
  earlier, RequestBoundary.request (requestId)
then
  RequestBoundary.respond (error: message, requestId)
```

### Matching.Reads.InterestedInYou

Authored path: `Matching.Reads.InterestedInYou`.
- Covered by [Matching](../design/compositions/Matching.md), line 129.
- Covered by [Matching](../design/compositions/Matching.md), line 139.

```reaction
when RequestBoundary.request (path: "/matching/interested-in-you", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Matching.Reads.InterestedInYou#2

Authored path: `Matching.Reads.InterestedInYou`.
- Covered by [Matching](../design/compositions/Matching.md), line 129.
- Covered by [Matching](../design/compositions/Matching.md), line 139.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Reads.InterestedInYou
where
  earlier, RequestBoundary.request (path: "/matching/interested-in-you", requestId, session)
then
  RequestBoundary.respond (interested: former "the users interested in (user)" with (user), requestId)
```

### Matching.Reads.Matches

Authored path: `Matching.Reads.Matches`.
- Covered by [Matching](../design/compositions/Matching.md), line 144.
- Covered by [Matching](../design/compositions/Matching.md), line 150.

```reaction
when RequestBoundary.request (path: "/matching/matches", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Matching.Reads.Matches#2

Authored path: `Matching.Reads.Matches`.
- Covered by [Matching](../design/compositions/Matching.md), line 144.
- Covered by [Matching](../design/compositions/Matching.md), line 150.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Reads.Matches
where
  earlier, RequestBoundary.request (path: "/matching/matches", requestId, session)
then
  RequestBoundary.respond (matches: former "the matches of (user)" with (user), requestId)
```

### Matching.Requests.Pass

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when RequestBoundary.request (other, path: "/matching/pass", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Matching.Requests.Pass:from-recommendation#2

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Pass
where
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  Recommending._recommendation (candidate: other, viewer: user)
then
  MutualMatching.pass (from: user, to: other)
```

### Matching.Requests.Pass:from-recommendation:passed-incoming#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when MutualMatching.pass (from: user, to: other), asked by Matching.Requests.Pass:from-recommendation#2
at the flow's settlement frontier
where
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.Pass:from-recommendation:passed-recommended#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when MutualMatching.pass (from: user, to: other), asked by Matching.Requests.Pass:from-recommendation#2
at the flow's settlement frontier
where
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  Recommending._recommendation (candidate: other, viewer: user)
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.Pass:incoming-interest#2

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Pass
where
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
then
  MutualMatching.pass (from: user, to: other)
```

### Matching.Requests.Pass:incoming-interest:passed-incoming#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when MutualMatching.pass (from: user, to: other), asked by Matching.Requests.Pass:incoming-interest#2
at the flow's settlement frontier
where
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.Pass:incoming-interest:passed-recommended#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when MutualMatching.pass (from: user, to: other), asked by Matching.Requests.Pass:incoming-interest#2
at the flow's settlement frontier
where
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  Recommending._recommendation (candidate: other, viewer: user)
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.Pass:no-incoming-interest#2

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Pass
where
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  no Recommending._recommendation (candidate: other, viewer: user)
then
  RequestBoundary.respond (error: "NO_INCOMING_INTEREST", requestId)
```

### Matching.Requests.Pass:no-incoming-interest:passed-incoming#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when RequestBoundary.respond (error: "NO_INCOMING_INTEREST", requestId), asked by Matching.Requests.Pass:no-incoming-interest#2
at the flow's settlement frontier
where
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Pass
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.Pass:no-incoming-interest:passed-recommended#3

Authored path: `Matching.Requests.Pass`.
- Covered by [Matching](../design/compositions/Matching.md), line 93.
- Covered by [Matching](../design/compositions/Matching.md), line 107.

```reaction
when RequestBoundary.respond (error: "NO_INCOMING_INTEREST", requestId), asked by Matching.Requests.Pass:no-incoming-interest#2
at the flow's settlement frontier
where
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Pass
  earlier, RequestBoundary.request (other, path: "/matching/pass", requestId, session)
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  Recommending._recommendation (candidate: other, viewer: user)
then
  RequestBoundary.respond (passed: true, requestId)
```

### Matching.Requests.ShowInterest:answering-interest

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
where
  time is the current flow's instant
  Sessioning._active (now: time, session) has (subject: user)
  no ProfileSetting._visibleCandidates (user) has (candidate: other)
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  no ProfileSetting._incompatibleCandidates (user) has (candidate: other)
then
  Sessioning.current (now: time, session)
```

### Matching.Requests.ShowInterest:answering-interest#2

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:answering-interest
where
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  MutualMatching.showInterest (from: user, note, to: other)
```

### Matching.Requests.ShowInterest:answering-interest:interest-after-pass#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
at the flow's settlement frontier
where
  matched is among [false]
  MutualMatching._decision (from: other, to: user) has (status: "PASSED")
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:answering-interest:interest-after-pass#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:answering-interest:interest-after-pass#3
where
  matched is among [true]
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:answering-interest
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  otherLink is matchesLink (user: other)
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:answering-interest:interest-after-pass#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:answering-interest:interest-after-pass#4
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  earlier, RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:answering-interest:interest-after-pass#3
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
at the flow's settlement frontier
where
  matched is among [false]
  no MutualMatching._decision (from: other, to: user) has (status: "PASSED")
  profile is profileLink (user)
  preview is messagePreview (content: note)
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:answering-interest
then
  Notifying.notify (actor: user, createdAt: time, link: profile, message: "Someone is interested in you!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: profile, message: "Someone is interested in you!", preview, recipient: other), asked by Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#3
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#4
where
  matched is among [true]
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:answering-interest
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  otherLink is matchesLink (user: other)
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#6

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#5
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  earlier, RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:answering-interest:interest-notifies-other#4
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:answering-interest:match-notifies-session-user#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
at the flow's settlement frontier
where
  matched is among [true]
  userLink is matchesLink (user)
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:answering-interest
then
  Notifying.notify (actor: other, createdAt: time, link: userLink, message: "It's a match!", preview: "", recipient: user)
```

### Matching.Requests.ShowInterest:answering-interest:match-notifies-session-user#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: other, createdAt: time, link: userLink, message: "It's a match!", preview: "", recipient: user), asked by Matching.Requests.ShowInterest:answering-interest:match-notifies-session-user#3
where
  otherLink is matchesLink (user: other)
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  matched is among [true]
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:answering-interest:match-notifies-session-user#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:answering-interest:match-notifies-session-user#4
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:answering-interest#2
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:visible-candidate

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
where
  time is the current flow's instant
  Sessioning._active (now: time, session) has (subject: user)
  ProfileSetting._visibleCandidates (user) has (candidate: other)
then
  Sessioning.current (now: time, session)
```

### Matching.Requests.ShowInterest:visible-candidate#2

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:visible-candidate
where
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  MutualMatching.showInterest (from: user, note, to: other)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
at the flow's settlement frontier
where
  matched is among [false]
  MutualMatching._decision (from: other, to: user) has (status: "PASSED")
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#3
where
  matched is among [true]
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:visible-candidate
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  otherLink is matchesLink (user: other)
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#4
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  earlier, RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:visible-candidate:interest-after-pass#3
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
at the flow's settlement frontier
where
  matched is among [false]
  no MutualMatching._decision (from: other, to: user) has (status: "PASSED")
  profile is profileLink (user)
  preview is messagePreview (content: note)
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:visible-candidate
then
  Notifying.notify (actor: user, createdAt: time, link: profile, message: "Someone is interested in you!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: profile, message: "Someone is interested in you!", preview, recipient: other), asked by Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#3
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#4
where
  matched is among [true]
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:visible-candidate
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  otherLink is matchesLink (user: other)
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#6

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#5
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  earlier, RequestBoundary.respond (matched, requestId), asked by Matching.Requests.ShowInterest:visible-candidate:interest-notifies-other#4
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterest:visible-candidate:match-notifies-session-user#3

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
at the flow's settlement frontier
where
  matched is among [true]
  userLink is matchesLink (user)
  earlier, Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterest:visible-candidate
then
  Notifying.notify (actor: other, createdAt: time, link: userLink, message: "It's a match!", preview: "", recipient: user)
```

### Matching.Requests.ShowInterest:visible-candidate:match-notifies-session-user#4

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: other, createdAt: time, link: userLink, message: "It's a match!", preview: "", recipient: user), asked by Matching.Requests.ShowInterest:visible-candidate:match-notifies-session-user#3
where
  otherLink is matchesLink (user: other)
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  matched is among [true]
  preview is messagePreview (content: note)
then
  Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other)
```

### Matching.Requests.ShowInterest:visible-candidate:match-notifies-session-user#5

Authored path: `Matching.Requests.ShowInterest`.
- Covered by [Matching](../design/compositions/Matching.md), line 21.
- Covered by [Matching](../design/compositions/Matching.md), line 80.

```reaction
when Notifying.notify (actor: user, createdAt: time, link: otherLink, message: "It's a match!", preview, recipient: other), asked by Matching.Requests.ShowInterest:visible-candidate:match-notifies-session-user#4
where
  earlier, MutualMatching.showInterest (from: user, note, to: other, matched), asked by Matching.Requests.ShowInterest:visible-candidate#2
  earlier, RequestBoundary.request (note, other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (matched, requestId)
```

### Matching.Requests.ShowInterestUnavailable

Authored path: `Matching.Requests.ShowInterestUnavailable`.
- Covered by [Matching](../design/compositions/Matching.md), line 32.
- Covered by [Matching](../design/compositions/Matching.md), line 81.

```reaction
when RequestBoundary.request (other, path: "/matching/show-interest", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Matching.Requests.ShowInterestUnavailable:incompatible-interest#2

Authored path: `Matching.Requests.ShowInterestUnavailable`.
- Covered by [Matching](../design/compositions/Matching.md), line 32.
- Covered by [Matching](../design/compositions/Matching.md), line 81.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterestUnavailable
where
  ProfileSetting._incompatibleCandidates (user) has (candidate: other)
  no ProfileSetting._visibleCandidates (user) has (candidate: other)
  MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
  earlier, RequestBoundary.request (other, path: "/matching/show-interest", requestId, session)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Matching.Requests.ShowInterestUnavailable:not-available#2

Authored path: `Matching.Requests.ShowInterestUnavailable`.
- Covered by [Matching](../design/compositions/Matching.md), line 32.
- Covered by [Matching](../design/compositions/Matching.md), line 81.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.ShowInterestUnavailable
where
  earlier, RequestBoundary.request (other, path: "/matching/show-interest", requestId, session)
  no ProfileSetting._visibleCandidates (user) has (candidate: other)
  no MutualMatching._decision (from: other, to: user) has (status: "INTERESTED")
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Matching.Requests.Unmatch

Authored path: `Matching.Requests.Unmatch`.
- Covered by [Matching](../design/compositions/Matching.md), line 112.
- Covered by [Matching](../design/compositions/Matching.md), line 124.

```reaction
when RequestBoundary.request (other, path: "/matching/unmatch", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Matching.Requests.Unmatch#2

Authored path: `Matching.Requests.Unmatch`.
- Covered by [Matching](../design/compositions/Matching.md), line 112.
- Covered by [Matching](../design/compositions/Matching.md), line 124.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Matching.Requests.Unmatch
where
  earlier, RequestBoundary.request (other, path: "/matching/unmatch", requestId, session)
then
  MutualMatching.unmatch (other, user)
```

### Matching.Requests.Unmatch#3

Authored path: `Matching.Requests.Unmatch`.
- Covered by [Matching](../design/compositions/Matching.md), line 112.
- Covered by [Matching](../design/compositions/Matching.md), line 124.

```reaction
when MutualMatching.unmatch (other, user), asked by Matching.Requests.Unmatch#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (other, path: "/matching/unmatch", requestId, session)
then
  RequestBoundary.respond (requestId, unmatched: true)
```

### Notifications.Reads.List

Authored path: `Notifications.Reads.List`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 18.
- Covered by [Notifications](../design/compositions/Notifications.md), line 25.

```reaction
when RequestBoundary.request (path: "/notifications/list", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Notifications.Reads.List#2

Authored path: `Notifications.Reads.List`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 18.
- Covered by [Notifications](../design/compositions/Notifications.md), line 25.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Notifications.Reads.List
where
  earlier, RequestBoundary.request (path: "/notifications/list", requestId, session)
then
  RequestBoundary.respond (notifications: former "the notifications of (user)" with (user), requestId)
```

### Notifications.Reads.ListUnread

Authored path: `Notifications.Reads.ListUnread`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 30.
- Covered by [Notifications](../design/compositions/Notifications.md), line 36.

```reaction
when RequestBoundary.request (path: "/notifications/unread", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Notifications.Reads.ListUnread#2

Authored path: `Notifications.Reads.ListUnread`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 30.
- Covered by [Notifications](../design/compositions/Notifications.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Notifications.Reads.ListUnread
where
  earlier, RequestBoundary.request (path: "/notifications/unread", requestId, session)
then
  RequestBoundary.respond (notifications: former "the unread notifications of (user)" with (user), requestId)
```

### Notifications.Requests.Dismiss

Authored path: `Notifications.Requests.Dismiss`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 56.
- Covered by [Notifications](../design/compositions/Notifications.md), line 65.

```reaction
when RequestBoundary.request (notification, path: "/notifications/dismiss", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Notifications.Requests.Dismiss#2

Authored path: `Notifications.Requests.Dismiss`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 56.
- Covered by [Notifications](../design/compositions/Notifications.md), line 65.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Notifications.Requests.Dismiss
where
  earlier, RequestBoundary.request (notification, path: "/notifications/dismiss", requestId, session)
then
  Notifying.dismissNotification (notification, user)
```

### Notifications.Requests.Dismiss#3

Authored path: `Notifications.Requests.Dismiss`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 56.
- Covered by [Notifications](../design/compositions/Notifications.md), line 65.

```reaction
when Notifying.dismissNotification (notification, user), asked by Notifications.Requests.Dismiss#2
where
  earlier, RequestBoundary.request (notification, path: "/notifications/dismiss", requestId, session)
then
  RequestBoundary.respond (notification, requestId)
```

### Notifications.Requests.MarkAsRead

Authored path: `Notifications.Requests.MarkAsRead`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 41.
- Covered by [Notifications](../design/compositions/Notifications.md), line 51.

```reaction
when RequestBoundary.request (notification, path: "/notifications/mark-read", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Notifications.Requests.MarkAsRead#2

Authored path: `Notifications.Requests.MarkAsRead`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 41.
- Covered by [Notifications](../design/compositions/Notifications.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Notifications.Requests.MarkAsRead
where
  earlier, RequestBoundary.request (notification, path: "/notifications/mark-read", requestId, session)
then
  Notifying.markAsRead (notification, user)
```

### Notifications.Requests.MarkAsRead#3

Authored path: `Notifications.Requests.MarkAsRead`.
- Covered by [Notifications](../design/compositions/Notifications.md), line 41.
- Covered by [Notifications](../design/compositions/Notifications.md), line 51.

```reaction
when Notifying.markAsRead (notification, user), asked by Notifications.Requests.MarkAsRead#2
where
  earlier, RequestBoundary.request (notification, path: "/notifications/mark-read", requestId, session)
then
  RequestBoundary.respond (notification, requestId)
```

### Photos.Reads.Gallery

Authored path: `Photos.Reads.Gallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 39.
- Covered by [Photos](../design/compositions/Photos.md), line 51.

```reaction
when RequestBoundary.request (other, path: "/photos/gallery", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Reads.Gallery:hidden-profile#2

Authored path: `Photos.Reads.Gallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 39.
- Covered by [Photos](../design/compositions/Photos.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Gallery
where
  earlier, RequestBoundary.request (other, path: "/photos/gallery", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: false)
  no MutualMatching._getMatches (user) has (other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Photos.Reads.Gallery:matched-hidden-profile#2

Authored path: `Photos.Reads.Gallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 39.
- Covered by [Photos](../design/compositions/Photos.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Gallery
where
  MutualMatching._getMatches (user) has (other)
  ProfileSetting._getProfile (user: other) has (visible: false)
  earlier, RequestBoundary.request (other, path: "/photos/gallery", requestId, session)
then
  RequestBoundary.respond (photos: former "the gallery photos of (user)" with (user: other), requestId)
```

### Photos.Reads.Gallery:no-profile#2

Authored path: `Photos.Reads.Gallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 39.
- Covered by [Photos](../design/compositions/Photos.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Gallery
where
  earlier, RequestBoundary.request (other, path: "/photos/gallery", requestId, session)
  no ProfileSetting._getProfile (user: other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Photos.Reads.Gallery:visible-profile#2

Authored path: `Photos.Reads.Gallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 39.
- Covered by [Photos](../design/compositions/Photos.md), line 51.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Gallery
where
  earlier, RequestBoundary.request (other, path: "/photos/gallery", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: true)
then
  RequestBoundary.respond (photos: former "the gallery photos of (user)" with (user: other), requestId)
```

### Photos.Reads.MyGallery

Authored path: `Photos.Reads.MyGallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 38.
- Covered by [Photos](../design/compositions/Photos.md), line 50.

```reaction
when RequestBoundary.request (path: "/photos/my-gallery", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Reads.MyGallery#2

Authored path: `Photos.Reads.MyGallery`.
- Covered by [Photos](../design/compositions/Photos.md), line 38.
- Covered by [Photos](../design/compositions/Photos.md), line 50.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.MyGallery
where
  earlier, RequestBoundary.request (path: "/photos/my-gallery", requestId, session)
then
  RequestBoundary.respond (photos: former "the gallery photos of (user)" with (user), requestId)
```

### Photos.Reads.MySlides

Authored path: `Photos.Reads.MySlides`.
- Covered by [Photos](../design/compositions/Photos.md), line 66.
- Covered by [Photos](../design/compositions/Photos.md), line 77.

```reaction
when RequestBoundary.request (path: "/photos/my-slides", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Reads.MySlides#2

Authored path: `Photos.Reads.MySlides`.
- Covered by [Photos](../design/compositions/Photos.md), line 66.
- Covered by [Photos](../design/compositions/Photos.md), line 77.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.MySlides
where
  earlier, RequestBoundary.request (path: "/photos/my-slides", requestId, session)
then
  RequestBoundary.respond (requestId, slides: former "the pitch slides of (user)" with (user))
```

### Photos.Reads.Profile

Authored path: `Photos.Reads.Profile`.
- Covered by [Photos](../design/compositions/Photos.md), line 19.
- Covered by [Photos](../design/compositions/Photos.md), line 27.

```reaction
when RequestBoundary.request (path: "/photos/profile", requestId, session, user: other)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Reads.Profile:has-photo#2

Authored path: `Photos.Reads.Profile`.
- Covered by [Photos](../design/compositions/Photos.md), line 19.
- Covered by [Photos](../design/compositions/Photos.md), line 27.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Profile
where
  earlier, RequestBoundary.request (path: "/photos/profile", requestId, session, user: other)
  Picturing._getProfilePhoto (user: other) has (image)
then
  RequestBoundary.respond (image, requestId)
```

### Photos.Reads.Profile:no-photo#2

Authored path: `Photos.Reads.Profile`.
- Covered by [Photos](../design/compositions/Photos.md), line 19.
- Covered by [Photos](../design/compositions/Photos.md), line 27.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Profile
where
  earlier, RequestBoundary.request (path: "/photos/profile", requestId, session, user: other)
  no Picturing._getProfilePhoto (user: other)
then
  RequestBoundary.respond (error: "NO_PHOTO", requestId)
```

### Photos.Reads.Slides

Authored path: `Photos.Reads.Slides`.
- Covered by [Photos](../design/compositions/Photos.md), line 67.
- Covered by [Photos](../design/compositions/Photos.md), line 78.

```reaction
when RequestBoundary.request (other, path: "/photos/slides", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Reads.Slides:hidden-profile#2

Authored path: `Photos.Reads.Slides`.
- Covered by [Photos](../design/compositions/Photos.md), line 67.
- Covered by [Photos](../design/compositions/Photos.md), line 78.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Slides
where
  earlier, RequestBoundary.request (other, path: "/photos/slides", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: false)
  no MutualMatching._getMatches (user) has (other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Photos.Reads.Slides:matched-hidden-profile#2

Authored path: `Photos.Reads.Slides`.
- Covered by [Photos](../design/compositions/Photos.md), line 67.
- Covered by [Photos](../design/compositions/Photos.md), line 78.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Slides
where
  MutualMatching._getMatches (user) has (other)
  ProfileSetting._getProfile (user: other) has (visible: false)
  earlier, RequestBoundary.request (other, path: "/photos/slides", requestId, session)
then
  RequestBoundary.respond (requestId, slides: former "the pitch slides of (user)" with (user: other))
```

### Photos.Reads.Slides:no-profile#2

Authored path: `Photos.Reads.Slides`.
- Covered by [Photos](../design/compositions/Photos.md), line 67.
- Covered by [Photos](../design/compositions/Photos.md), line 78.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Slides
where
  earlier, RequestBoundary.request (other, path: "/photos/slides", requestId, session)
  no ProfileSetting._getProfile (user: other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Photos.Reads.Slides:visible-profile#2

Authored path: `Photos.Reads.Slides`.
- Covered by [Photos](../design/compositions/Photos.md), line 67.
- Covered by [Photos](../design/compositions/Photos.md), line 78.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Reads.Slides
where
  earlier, RequestBoundary.request (other, path: "/photos/slides", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: true)
then
  RequestBoundary.respond (requestId, slides: former "the pitch slides of (user)" with (user: other))
```

### Photos.Requests.Add

Authored path: `Photos.Requests.Add`.
- Covered by [Photos](../design/compositions/Photos.md), line 32.
- Covered by [Photos](../design/compositions/Photos.md), line 48.

```reaction
when RequestBoundary.request (caption, image, path: "/photos/add", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.Add#2

Authored path: `Photos.Requests.Add`.
- Covered by [Photos](../design/compositions/Photos.md), line 32.
- Covered by [Photos](../design/compositions/Photos.md), line 48.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.Add
where
  earlier, RequestBoundary.request (caption, image, path: "/photos/add", requestId, session)
then
  Picturing.addGalleryPhoto (caption, image, uploadedAt: time, user)
```

### Photos.Requests.Add#3

Authored path: `Photos.Requests.Add`.
- Covered by [Photos](../design/compositions/Photos.md), line 32.
- Covered by [Photos](../design/compositions/Photos.md), line 48.

```reaction
when Picturing.addGalleryPhoto (caption, image, uploadedAt: time, user, photo), asked by Photos.Requests.Add#2
where
  earlier, RequestBoundary.request (caption, image, path: "/photos/add", requestId, session)
then
  RequestBoundary.respond (photo, requestId)
```

### Photos.Requests.AddSlide

Authored path: `Photos.Requests.AddSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 57.
- Covered by [Photos](../design/compositions/Photos.md), line 75.

```reaction
when RequestBoundary.request (caption, image, path: "/photos/add-slide", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.AddSlide:builder#2

Authored path: `Photos.Requests.AddSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 57.
- Covered by [Photos](../design/compositions/Photos.md), line 75.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.AddSlide
where
  ProfileSetting._getProfile (user) has (role: "BUILDER")
  earlier, RequestBoundary.request (caption, image, path: "/photos/add-slide", requestId, session)
then
  RequestBoundary.respond (error: "SLIDES_NOT_FOUNDER", requestId)
```

### Photos.Requests.AddSlide:founder#2

Authored path: `Photos.Requests.AddSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 57.
- Covered by [Photos](../design/compositions/Photos.md), line 75.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.AddSlide
where
  ProfileSetting._getProfile (user) has (role)
  role is among ["FOUNDER", "BOTH"]
  earlier, RequestBoundary.request (caption, image, path: "/photos/add-slide", requestId, session)
then
  Picturing.addPitchSlide (caption, image, uploadedAt: time, user)
```

### Photos.Requests.AddSlide:founder#3

Authored path: `Photos.Requests.AddSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 57.
- Covered by [Photos](../design/compositions/Photos.md), line 75.

```reaction
when Picturing.addPitchSlide (caption, image, uploadedAt: time, user, slide), asked by Photos.Requests.AddSlide:founder#2
where
  earlier, RequestBoundary.request (caption, image, path: "/photos/add-slide", requestId, session)
then
  RequestBoundary.respond (requestId, slide)
```

### Photos.Requests.AddSlide:no-profile#2

Authored path: `Photos.Requests.AddSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 57.
- Covered by [Photos](../design/compositions/Photos.md), line 75.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.AddSlide
where
  no ProfileSetting._getProfile (user)
  earlier, RequestBoundary.request (caption, image, path: "/photos/add-slide", requestId, session)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Photos.Requests.Remove

Authored path: `Photos.Requests.Remove`.
- Covered by [Photos](../design/compositions/Photos.md), line 35.
- Covered by [Photos](../design/compositions/Photos.md), line 49.

```reaction
when RequestBoundary.request (path: "/photos/remove", photo, requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.Remove#2

Authored path: `Photos.Requests.Remove`.
- Covered by [Photos](../design/compositions/Photos.md), line 35.
- Covered by [Photos](../design/compositions/Photos.md), line 49.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.Remove
where
  earlier, RequestBoundary.request (path: "/photos/remove", photo, requestId, session)
then
  Picturing.removeGalleryPhoto (photo, user)
```

### Photos.Requests.Remove#3

Authored path: `Photos.Requests.Remove`.
- Covered by [Photos](../design/compositions/Photos.md), line 35.
- Covered by [Photos](../design/compositions/Photos.md), line 49.

```reaction
when Picturing.removeGalleryPhoto (photo, user), asked by Photos.Requests.Remove#2
where
  earlier, RequestBoundary.request (path: "/photos/remove", photo, requestId, session)
then
  RequestBoundary.respond (removed: true, requestId)
```

### Photos.Requests.RemoveProfile

Authored path: `Photos.Requests.RemoveProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 14.
- Covered by [Photos](../design/compositions/Photos.md), line 26.

```reaction
when RequestBoundary.request (path: "/photos/remove-profile", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.RemoveProfile#2

Authored path: `Photos.Requests.RemoveProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 14.
- Covered by [Photos](../design/compositions/Photos.md), line 26.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.RemoveProfile
then
  Picturing.removeProfilePhoto (user)
```

### Photos.Requests.RemoveProfile#3

Authored path: `Photos.Requests.RemoveProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 14.
- Covered by [Photos](../design/compositions/Photos.md), line 26.

```reaction
when Picturing.removeProfilePhoto (user), asked by Photos.Requests.RemoveProfile#2
where
  earlier, RequestBoundary.request (path: "/photos/remove-profile", requestId, session)
then
  RequestBoundary.respond (removed: true, requestId)
```

### Photos.Requests.RemoveSlide

Authored path: `Photos.Requests.RemoveSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 63.
- Covered by [Photos](../design/compositions/Photos.md), line 76.

```reaction
when RequestBoundary.request (path: "/photos/remove-slide", requestId, session, slide)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.RemoveSlide#2

Authored path: `Photos.Requests.RemoveSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 63.
- Covered by [Photos](../design/compositions/Photos.md), line 76.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.RemoveSlide
where
  earlier, RequestBoundary.request (path: "/photos/remove-slide", requestId, session, slide)
then
  Picturing.removePitchSlide (slide, user)
```

### Photos.Requests.RemoveSlide#3

Authored path: `Photos.Requests.RemoveSlide`.
- Covered by [Photos](../design/compositions/Photos.md), line 63.
- Covered by [Photos](../design/compositions/Photos.md), line 76.

```reaction
when Picturing.removePitchSlide (slide, user), asked by Photos.Requests.RemoveSlide#2
where
  earlier, RequestBoundary.request (path: "/photos/remove-slide", requestId, session, slide)
then
  RequestBoundary.respond (removed: true, requestId)
```

### Photos.Requests.SetProfile

Authored path: `Photos.Requests.SetProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 12.
- Covered by [Photos](../design/compositions/Photos.md), line 25.

```reaction
when RequestBoundary.request (image, path: "/photos/set-profile", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Photos.Requests.SetProfile#2

Authored path: `Photos.Requests.SetProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 12.
- Covered by [Photos](../design/compositions/Photos.md), line 25.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Photos.Requests.SetProfile
where
  earlier, RequestBoundary.request (image, path: "/photos/set-profile", requestId, session)
then
  Picturing.setProfilePhoto (image, uploadedAt: time, user)
```

### Photos.Requests.SetProfile#3

Authored path: `Photos.Requests.SetProfile`.
- Covered by [Photos](../design/compositions/Photos.md), line 12.
- Covered by [Photos](../design/compositions/Photos.md), line 25.

```reaction
when Picturing.setProfilePhoto (image, uploadedAt: time, user), asked by Photos.Requests.SetProfile#2
where
  earlier, RequestBoundary.request (image, path: "/photos/set-profile", requestId, session)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Portraits.Reads.Get

Authored path: `Portraits.Reads.Get`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 27.
- Covered by [Portraits](../design/compositions/Portraits.md), line 36.

```reaction
when RequestBoundary.request (path: "/avatars/get", requestId, session, user: other)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Portraits.Reads.Get:has-portrait#2

Authored path: `Portraits.Reads.Get`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 27.
- Covered by [Portraits](../design/compositions/Portraits.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Portraits.Reads.Get
where
  earlier, RequestBoundary.request (path: "/avatars/get", requestId, session, user: other)
  Portraying._getPortrait (user: other) has (color, figure)
  whether Picturing._getProfilePhoto (user: other) has (image)
then
  RequestBoundary.respond (color, figure, image, requestId)
```

### Portraits.Reads.Get:no-portrait#2

Authored path: `Portraits.Reads.Get`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 27.
- Covered by [Portraits](../design/compositions/Portraits.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Portraits.Reads.Get
where
  earlier, RequestBoundary.request (path: "/avatars/get", requestId, session, user: other)
  no Portraying._getPortrait (user: other)
  no Picturing._getProfilePhoto (user: other)
then
  RequestBoundary.respond (error: "NO_PORTRAIT", requestId)
```

### Portraits.Reads.Get:photo-only#2

Authored path: `Portraits.Reads.Get`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 27.
- Covered by [Portraits](../design/compositions/Portraits.md), line 36.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Portraits.Reads.Get
where
  earlier, RequestBoundary.request (path: "/avatars/get", requestId, session, user: other)
  no Portraying._getPortrait (user: other)
  Picturing._getProfilePhoto (user: other) has (image)
then
  RequestBoundary.respond (image, requestId)
```

### Portraits.Requests.Set

Authored path: `Portraits.Requests.Set`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 15.
- Covered by [Portraits](../design/compositions/Portraits.md), line 22.

```reaction
when RequestBoundary.request (color, figure, path: "/avatars/set", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Portraits.Requests.Set#2

Authored path: `Portraits.Requests.Set`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 15.
- Covered by [Portraits](../design/compositions/Portraits.md), line 22.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Portraits.Requests.Set
where
  earlier, RequestBoundary.request (color, figure, path: "/avatars/set", requestId, session)
then
  Portraying.setPortrait (color, figure, user)
```

### Portraits.Requests.Set#3

Authored path: `Portraits.Requests.Set`.
- Covered by [Portraits](../design/compositions/Portraits.md), line 15.
- Covered by [Portraits](../design/compositions/Portraits.md), line 22.

```reaction
when Portraying.setPortrait (color, figure, user), asked by Portraits.Requests.Set#2
where
  earlier, RequestBoundary.request (color, figure, path: "/avatars/set", requestId, session)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Profiles.Reads.Mine

Authored path: `Profiles.Reads.Mine`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 173.
- Covered by [Profiles](../design/compositions/Profiles.md), line 180.

```reaction
when RequestBoundary.request (path: "/profiles/mine", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Reads.Mine:has-profile#2

Authored path: `Profiles.Reads.Mine`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 173.
- Covered by [Profiles](../design/compositions/Profiles.md), line 180.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.Mine
where
  ProfileSetting._getProfile (user) has (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, neededSkills, profile, role, skills, university, visible)
  whether ProfileSetting._getProfile (user) has (startupPitch)
  earlier, RequestBoundary.request (path: "/profiles/mine", requestId, session)
then
  RequestBoundary.respond (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, neededSkills, profile, requestId, role, skills, startupPitch, university, visible)
```

### Profiles.Reads.Mine:no-profile#2

Authored path: `Profiles.Reads.Mine`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 173.
- Covered by [Profiles](../design/compositions/Profiles.md), line 180.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.Mine
where
  no ProfileSetting._getProfile (user)
  earlier, RequestBoundary.request (path: "/profiles/mine", requestId, session)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Profiles.Reads.View

Authored path: `Profiles.Reads.View`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 185.
- Covered by [Profiles](../design/compositions/Profiles.md), line 202.

```reaction
when RequestBoundary.request (other, path: "/profiles/view", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Reads.View:hidden-profile#2

Authored path: `Profiles.Reads.View`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 185.
- Covered by [Profiles](../design/compositions/Profiles.md), line 202.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/profiles/view", requestId, session)
  ProfileSetting._getProfile (user: other) has (visible: false)
  no MutualMatching._getMatches (user) has (other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Profiles.Reads.View:matched-hidden-profile#2

Authored path: `Profiles.Reads.View`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 185.
- Covered by [Profiles](../design/compositions/Profiles.md), line 202.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.View
where
  MutualMatching._getMatches (user) has (other)
  ProfileSetting._getProfile (user: other) has (availability, displayName, experience, graduationYear, interests, location, major, neededSkills, role, skills, university, visible: false)
  whether ProfileSetting._getProfile (user: other) has (startupPitch)
  earlier, RequestBoundary.request (other, path: "/profiles/view", requestId, session)
then
  RequestBoundary.respond (availability, experience, graduationYear, interests, location, major, name: displayName, neededSkills, requestId, role, skills, startupPitch, university)
```

### Profiles.Reads.View:no-profile#2

Authored path: `Profiles.Reads.View`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 185.
- Covered by [Profiles](../design/compositions/Profiles.md), line 202.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/profiles/view", requestId, session)
  no ProfileSetting._getProfile (user: other)
then
  RequestBoundary.respond (error: "NO_PROFILE", requestId)
```

### Profiles.Reads.View:visible-profile#2

Authored path: `Profiles.Reads.View`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 185.
- Covered by [Profiles](../design/compositions/Profiles.md), line 202.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Reads.View
where
  earlier, RequestBoundary.request (other, path: "/profiles/view", requestId, session)
  ProfileSetting._getProfile (user: other) has (availability, displayName, experience, graduationYear, interests, location, major, neededSkills, role, skills, university, visible: true)
  whether ProfileSetting._getProfile (user: other) has (startupPitch)
then
  RequestBoundary.respond (availability, experience, graduationYear, interests, location, major, name: displayName, neededSkills, requestId, role, skills, startupPitch, university)
```

### Profiles.Refreshing.DeactivateBackOnHide

Authored path: `Profiles.Refreshing.DeactivateBackOnHide`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 162.

```reaction
when ProfileSetting.hideProfile (user)
where
  ProfileSetting._visibleCandidates (user) has (candidate)
  Recommending._recommendation (candidate: user, viewer: candidate) has (eligible: true)
then
  Recommending.deactivateRecommendation (candidate: user, viewer: candidate)
```

### Profiles.Refreshing.DeactivateBackOnRoleChange

Authored path: `Profiles.Refreshing.DeactivateBackOnRoleChange`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 128.

```reaction
when ProfileSetting.setRole (user)
where
  ProfileSetting._incompatibleCandidates (user) has (candidate)
  Recommending._recommendation (candidate: user, viewer: candidate) has (eligible: true)
then
  Recommending.deactivateRecommendation (candidate: user, viewer: candidate)
```

### Profiles.Refreshing.DeactivateForwardOnHide

Authored path: `Profiles.Refreshing.DeactivateForwardOnHide`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 161.

```reaction
when ProfileSetting.hideProfile (user)
where
  ProfileSetting._visibleCandidates (user) has (candidate)
  Recommending._recommendation (candidate, viewer: user) has (eligible: true)
then
  Recommending.deactivateRecommendation (candidate, viewer: user)
```

### Profiles.Refreshing.DeactivateForwardOnRoleChange

Authored path: `Profiles.Refreshing.DeactivateForwardOnRoleChange`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 126.

```reaction
when ProfileSetting.setRole (user)
where
  ProfileSetting._incompatibleCandidates (user) has (candidate)
  Recommending._recommendation (candidate, viewer: user) has (eligible: true)
then
  Recommending.deactivateRecommendation (candidate, viewer: user)
```

### Profiles.Refreshing.RefreshOnNeeds

Authored path: `Profiles.Refreshing.RefreshOnNeeds`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 20.

```reaction
when ProfileSetting.setNeededSkills (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Profiles.Refreshing.RefreshOnNeeds#2

Authored path: `Profiles.Refreshing.RefreshOnNeeds`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 20.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Profiles.Refreshing.RefreshOnNeeds
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Profiles.Refreshing.RefreshOnPitch

Authored path: `Profiles.Refreshing.RefreshOnPitch`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 19.

```reaction
when ProfileSetting.setStartupPitch (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Profiles.Refreshing.RefreshOnPitch#2

Authored path: `Profiles.Refreshing.RefreshOnPitch`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 19.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Profiles.Refreshing.RefreshOnPitch
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Profiles.Refreshing.RefreshOnPublish

Authored path: `Profiles.Refreshing.RefreshOnPublish`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 17.

```reaction
when ProfileSetting.publishProfile (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Profiles.Refreshing.RefreshOnPublish#2

Authored path: `Profiles.Refreshing.RefreshOnPublish`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 17.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Profiles.Refreshing.RefreshOnPublish
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Profiles.Refreshing.RefreshOnRoleChange

Authored path: `Profiles.Refreshing.RefreshOnRoleChange`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 21.

```reaction
when ProfileSetting.setRole (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Profiles.Refreshing.RefreshOnRoleChange#2

Authored path: `Profiles.Refreshing.RefreshOnRoleChange`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 21.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Profiles.Refreshing.RefreshOnRoleChange
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Profiles.Refreshing.RefreshOnUpdate

Authored path: `Profiles.Refreshing.RefreshOnUpdate`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 18.

```reaction
when ProfileSetting.updateProfile (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Profiles.Refreshing.RefreshOnUpdate#2

Authored path: `Profiles.Refreshing.RefreshOnUpdate`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 18.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Profiles.Refreshing.RefreshOnUpdate
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Profiles.Requests.Create

Authored path: `Profiles.Requests.Create`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 63.
- Covered by [Profiles](../design/compositions/Profiles.md), line 71.

```reaction
when RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/create", requestId, role, session, skills, university)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.Create#2

Authored path: `Profiles.Requests.Create`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 63.
- Covered by [Profiles](../design/compositions/Profiles.md), line 71.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.Create
where
  earlier, RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/create", requestId, role, session, skills, university)
then
  ProfileSetting.createProfile (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, role, skills, university, user)
```

### Profiles.Requests.Create#3

Authored path: `Profiles.Requests.Create`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 63.
- Covered by [Profiles](../design/compositions/Profiles.md), line 71.

```reaction
when ProfileSetting.createProfile (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, role, skills, university, user, profile), asked by Profiles.Requests.Create#2
where
  earlier, RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/create", requestId, role, session, skills, university)
then
  RequestBoundary.respond (profile, requestId)
```

### Profiles.Requests.Hide

Authored path: `Profiles.Requests.Hide`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 154.
- Covered by [Profiles](../design/compositions/Profiles.md), line 168.

```reaction
when RequestBoundary.request (path: "/profiles/hide", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.Hide#2

Authored path: `Profiles.Requests.Hide`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 154.
- Covered by [Profiles](../design/compositions/Profiles.md), line 168.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.Hide
then
  ProfileSetting.hideProfile (user)
```

### Profiles.Requests.Hide#3

Authored path: `Profiles.Requests.Hide`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 154.
- Covered by [Profiles](../design/compositions/Profiles.md), line 168.

```reaction
when ProfileSetting.hideProfile (user), asked by Profiles.Requests.Hide#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (path: "/profiles/hide", requestId, session)
then
  RequestBoundary.respond (hidden: true, requestId)
```

### Profiles.Requests.Publish

Authored path: `Profiles.Requests.Publish`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 141.
- Covered by [Profiles](../design/compositions/Profiles.md), line 149.

```reaction
when RequestBoundary.request (path: "/profiles/publish", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.Publish#2

Authored path: `Profiles.Requests.Publish`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 141.
- Covered by [Profiles](../design/compositions/Profiles.md), line 149.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.Publish
then
  ProfileSetting.publishProfile (user)
```

### Profiles.Requests.Publish#3

Authored path: `Profiles.Requests.Publish`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 141.
- Covered by [Profiles](../design/compositions/Profiles.md), line 149.

```reaction
when ProfileSetting.publishProfile (user), asked by Profiles.Requests.Publish#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (path: "/profiles/publish", requestId, session)
then
  RequestBoundary.respond (published: true, requestId)
```

### Profiles.Requests.SetNeededSkills

Authored path: `Profiles.Requests.SetNeededSkills`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 101.
- Covered by [Profiles](../design/compositions/Profiles.md), line 109.

```reaction
when RequestBoundary.request (path: "/profiles/set-needed-skills", requestId, session, skills)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.SetNeededSkills#2

Authored path: `Profiles.Requests.SetNeededSkills`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 101.
- Covered by [Profiles](../design/compositions/Profiles.md), line 109.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.SetNeededSkills
where
  earlier, RequestBoundary.request (path: "/profiles/set-needed-skills", requestId, session, skills)
then
  ProfileSetting.setNeededSkills (skills, user)
```

### Profiles.Requests.SetNeededSkills#3

Authored path: `Profiles.Requests.SetNeededSkills`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 101.
- Covered by [Profiles](../design/compositions/Profiles.md), line 109.

```reaction
when ProfileSetting.setNeededSkills (skills, user), asked by Profiles.Requests.SetNeededSkills#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (path: "/profiles/set-needed-skills", requestId, session, skills)
then
  RequestBoundary.respond (neededSkillsSet: true, requestId)
```

### Profiles.Requests.SetPitch

Authored path: `Profiles.Requests.SetPitch`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 89.
- Covered by [Profiles](../design/compositions/Profiles.md), line 96.

```reaction
when RequestBoundary.request (path: "/profiles/set-pitch", pitch, requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.SetPitch#2

Authored path: `Profiles.Requests.SetPitch`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 89.
- Covered by [Profiles](../design/compositions/Profiles.md), line 96.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.SetPitch
where
  earlier, RequestBoundary.request (path: "/profiles/set-pitch", pitch, requestId, session)
then
  ProfileSetting.setStartupPitch (pitch, user)
```

### Profiles.Requests.SetPitch#3

Authored path: `Profiles.Requests.SetPitch`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 89.
- Covered by [Profiles](../design/compositions/Profiles.md), line 96.

```reaction
when ProfileSetting.setStartupPitch (pitch, user), asked by Profiles.Requests.SetPitch#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (path: "/profiles/set-pitch", pitch, requestId, session)
then
  RequestBoundary.respond (pitchSet: true, requestId)
```

### Profiles.Requests.SetRole

Authored path: `Profiles.Requests.SetRole`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 114.
- Covered by [Profiles](../design/compositions/Profiles.md), line 136.

```reaction
when RequestBoundary.request (path: "/profiles/set-role", pitch, requestId, role, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.SetRole#2

Authored path: `Profiles.Requests.SetRole`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 114.
- Covered by [Profiles](../design/compositions/Profiles.md), line 136.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.SetRole
where
  earlier, RequestBoundary.request (path: "/profiles/set-role", pitch, requestId, role, session)
then
  ProfileSetting.setRole (pitch, role, user)
```

### Profiles.Requests.SetRole#3

Authored path: `Profiles.Requests.SetRole`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 114.
- Covered by [Profiles](../design/compositions/Profiles.md), line 136.

```reaction
when ProfileSetting.setRole (pitch, role, user), asked by Profiles.Requests.SetRole#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (path: "/profiles/set-role", pitch, requestId, role, session)
then
  RequestBoundary.respond (requestId, role)
```

### Profiles.Requests.Update

Authored path: `Profiles.Requests.Update`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 76.
- Covered by [Profiles](../design/compositions/Profiles.md), line 84.

```reaction
when RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/update", requestId, session, skills, university)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Profiles.Requests.Update#2

Authored path: `Profiles.Requests.Update`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 76.
- Covered by [Profiles](../design/compositions/Profiles.md), line 84.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Profiles.Requests.Update
where
  earlier, RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/update", requestId, session, skills, university)
then
  ProfileSetting.updateProfile (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, skills, university, user)
```

### Profiles.Requests.Update#3

Authored path: `Profiles.Requests.Update`.
- Covered by [Profiles](../design/compositions/Profiles.md), line 76.
- Covered by [Profiles](../design/compositions/Profiles.md), line 84.

```reaction
when ProfileSetting.updateProfile (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, skills, university, user), asked by Profiles.Requests.Update#2
at the flow's settlement frontier
where
  earlier, RequestBoundary.request (availability, experience, graduationYear, interests, latitude, location, longitude, major, name, path: "/profiles/update", requestId, session, skills, university)
then
  RequestBoundary.respond (requestId, updated: true)
```

### Recommendations.Matching.MarkInterestedOnShowInterest

Authored path: `Recommendations.Matching.MarkInterestedOnShowInterest`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 115.

```reaction
when MutualMatching.showInterest (from, to)
where
  Recommending._recommendation (candidate: to, viewer: from) has (status)
  status is among ["AVAILABLE", "SEE_LATER"]
then
  Recommending.markInterested (candidate: to, viewer: from)
```

### Recommendations.Matching.MarkPassedOnPass

Authored path: `Recommendations.Matching.MarkPassedOnPass`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 120.

```reaction
when MutualMatching.pass (from, to)
where
  Recommending._recommendation (candidate: to, viewer: from) has (status)
  status is among ["AVAILABLE", "SEE_LATER", "INTERESTED"]
then
  Recommending.markPassed (candidate: to, viewer: from)
```

### Recommendations.Reads.Feed

Authored path: `Recommendations.Reads.Feed`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 64.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 71.

```reaction
when RequestBoundary.request (path: "/recommendations/feed", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Reads.Feed#2

Authored path: `Recommendations.Reads.Feed`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 64.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 71.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Reads.Feed
where
  earlier, RequestBoundary.request (path: "/recommendations/feed", requestId, session)
then
  RequestBoundary.respond (feed: former "the feed of (viewer)" with (viewer: user), requestId)
```

### Recommendations.Reads.Preferences

Authored path: `Recommendations.Reads.Preferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 53.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 59.

```reaction
when RequestBoundary.request (path: "/recommendations/preferences", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Reads.Preferences:defaults#2

Authored path: `Recommendations.Reads.Preferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 53.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 59.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Reads.Preferences
where
  no Recommending._getPreferences (user)
  earlier, RequestBoundary.request (path: "/recommendations/preferences", requestId, session)
then
  RequestBoundary.respond (availability: null, distance: null, interests: [], requestId, skills: [], universities: [])
```

### Recommendations.Reads.Preferences:saved#2

Authored path: `Recommendations.Reads.Preferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 53.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 59.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Reads.Preferences
where
  Recommending._getPreferences (user) has (interests, skills, universities)
  whether Recommending._getPreferences (user) has (distance)
  whether Recommending._getPreferences (user) has (availability)
  earlier, RequestBoundary.request (path: "/recommendations/preferences", requestId, session)
then
  RequestBoundary.respond (availability, distance, interests, requestId, skills, universities)
```

### Recommendations.Reads.Saved

Authored path: `Recommendations.Reads.Saved`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 81.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 92.

```reaction
when RequestBoundary.request (path: "/recommendations/saved", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Reads.Saved#2

Authored path: `Recommendations.Reads.Saved`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 81.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 92.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Reads.Saved
where
  earlier, RequestBoundary.request (path: "/recommendations/saved", requestId, session)
then
  RequestBoundary.respond (requestId, saved: former "the saved candidates of (viewer)" with (viewer: user))
```

### Recommendations.Refreshing.RefreshOnPreferences

Authored path: `Recommendations.Refreshing.RefreshOnPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 29.

```reaction
when Recommending.setPreferences (user)
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityForward, interests: userInterestsForward, latitude: userLatitudeForward, longitude: userLongitudeForward, neededSkills: userNeededSkillsForward, skills: userSkillsForward, university: userUniversityForward, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityForward, candidate: candidateForward, interests: candidateInterestsForward, latitude: candidateLatitudeForward, longitude: candidateLongitudeForward, neededSkills: candidateNeededSkillsForward, skills: candidateSkillsForward, university: candidateUniversityForward)
then
  Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward)
```

### Recommendations.Refreshing.RefreshOnPreferences#2

Authored path: `Recommendations.Refreshing.RefreshOnPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 29.

```reaction
when Recommending.refreshRecommendation (candidate: candidateForward, candidateAvailability: candidateAvailabilityForward, candidateInterests: candidateInterestsForward, candidateLatitude: candidateLatitudeForward, candidateLongitude: candidateLongitudeForward, candidateNeededSkills: candidateNeededSkillsForward, candidateSkills: candidateSkillsForward, candidateUniversity: candidateUniversityForward, viewer: user, viewerAvailability: userAvailabilityForward, viewerInterests: userInterestsForward, viewerLatitude: userLatitudeForward, viewerLongitude: userLongitudeForward, viewerNeededSkills: userNeededSkillsForward, viewerSkills: userSkillsForward, viewerUniversity: userUniversityForward), asked by Recommendations.Refreshing.RefreshOnPreferences
where
  ProfileSetting._recommendationData (user) has (availability: userAvailabilityBack, interests: userInterestsBack, latitude: userLatitudeBack, longitude: userLongitudeBack, neededSkills: userNeededSkillsBack, skills: userSkillsBack, university: userUniversityBack, visible: true)
  ProfileSetting._visibleCandidates (user) has (availability: candidateAvailabilityBack, candidate: candidateBack, interests: candidateInterestsBack, latitude: candidateLatitudeBack, longitude: candidateLongitudeBack, neededSkills: candidateNeededSkillsBack, skills: candidateSkillsBack, university: candidateUniversityBack)
then
  Recommending.refreshRecommendation (candidate: user, candidateAvailability: userAvailabilityBack, candidateInterests: userInterestsBack, candidateLatitude: userLatitudeBack, candidateLongitude: userLongitudeBack, candidateNeededSkills: userNeededSkillsBack, candidateSkills: userSkillsBack, candidateUniversity: userUniversityBack, viewer: candidateBack, viewerAvailability: candidateAvailabilityBack, viewerInterests: candidateInterestsBack, viewerLatitude: candidateLatitudeBack, viewerLongitude: candidateLongitudeBack, viewerNeededSkills: candidateNeededSkillsBack, viewerSkills: candidateSkillsBack, viewerUniversity: candidateUniversityBack)
```

### Recommendations.Requests.ReturnToFeed

Authored path: `Recommendations.Requests.ReturnToFeed`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 85.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 91.

```reaction
when RequestBoundary.request (candidate, path: "/recommendations/return-to-feed", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Requests.ReturnToFeed#2

Authored path: `Recommendations.Requests.ReturnToFeed`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 85.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 91.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.ReturnToFeed
where
  earlier, RequestBoundary.request (candidate, path: "/recommendations/return-to-feed", requestId, session)
then
  Recommending.returnToFeed (candidate, viewer: user)
```

### Recommendations.Requests.ReturnToFeed#3

Authored path: `Recommendations.Requests.ReturnToFeed`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 85.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 91.

```reaction
when Recommending.returnToFeed (candidate, viewer: user), asked by Recommendations.Requests.ReturnToFeed#2
where
  earlier, RequestBoundary.request (candidate, path: "/recommendations/return-to-feed", requestId, session)
then
  RequestBoundary.respond (requestId, returned: true)
```

### Recommendations.Requests.SeeLater

Authored path: `Recommendations.Requests.SeeLater`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 76.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 90.

```reaction
when RequestBoundary.request (candidate, path: "/recommendations/see-later", requestId, session)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Requests.SeeLater#2

Authored path: `Recommendations.Requests.SeeLater`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 76.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 90.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SeeLater
where
  earlier, RequestBoundary.request (candidate, path: "/recommendations/see-later", requestId, session)
then
  Recommending.seeLater (candidate, viewer: user)
```

### Recommendations.Requests.SeeLater#3

Authored path: `Recommendations.Requests.SeeLater`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 76.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 90.

```reaction
when Recommending.seeLater (candidate, viewer: user), asked by Recommendations.Requests.SeeLater#2
where
  earlier, RequestBoundary.request (candidate, path: "/recommendations/see-later", requestId, session)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Requests.SetPreferences

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
where
  time is the current flow's instant
then
  Sessioning.current (now: time, session)
```

### Recommendations.Requests.SetPreferences:availability-only#2

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
  hasDistance is numberSupplied (value: distance)
  hasDistance is among [false]
  hasAvailability is numberSupplied (value: availability)
  hasAvailability is among [true]
then
  Recommending.setPreferences (availability, interests, skills, universities, user)
```

### Recommendations.Requests.SetPreferences:availability-only#3

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Recommending.setPreferences (availability, interests, skills, universities, user), asked by Recommendations.Requests.SetPreferences:availability-only#2
at the flow's settlement frontier
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Requests.SetPreferences:distance-and-availability#2

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
  hasDistance is numberSupplied (value: distance)
  hasDistance is among [true]
  hasAvailability is numberSupplied (value: availability)
  hasAvailability is among [true]
then
  Recommending.setPreferences (availability, distance, interests, skills, universities, user)
```

### Recommendations.Requests.SetPreferences:distance-and-availability#3

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Recommending.setPreferences (availability, distance, interests, skills, universities, user), asked by Recommendations.Requests.SetPreferences:distance-and-availability#2
at the flow's settlement frontier
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Requests.SetPreferences:distance-only#2

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
  hasDistance is numberSupplied (value: distance)
  hasDistance is among [true]
  hasAvailability is numberSupplied (value: availability)
  hasAvailability is among [false]
then
  Recommending.setPreferences (distance, interests, skills, universities, user)
```

### Recommendations.Requests.SetPreferences:distance-only#3

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Recommending.setPreferences (distance, interests, skills, universities, user), asked by Recommendations.Requests.SetPreferences:distance-only#2
at the flow's settlement frontier
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Requests.SetPreferences:no-numbers#2

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
  hasDistance is numberSupplied (value: distance)
  hasDistance is among [false]
  hasAvailability is numberSupplied (value: availability)
  hasAvailability is among [false]
then
  Recommending.setPreferences (interests, skills, universities, user)
```

### Recommendations.Requests.SetPreferences:no-numbers#3

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Recommending.setPreferences (interests, skills, universities, user), asked by Recommendations.Requests.SetPreferences:no-numbers#2
at the flow's settlement frontier
where
  ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Requests.SetPreferences:no-profile#2

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
where
  no ProfileSetting._recommendationData (user)
  earlier, RequestBoundary.request (availability, distance, interests, path: "/recommendations/set-preferences", requestId, session, skills, universities)
then
  RequestBoundary.respond (error: "PREFERENCES_NEED_PROFILE", requestId)
```

### Recommendations.Requests.SetPreferences:no-profile#3

Authored path: `Recommendations.Requests.SetPreferences`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 14.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 43.

```reaction
when RequestBoundary.respond (error: "PREFERENCES_NEED_PROFILE", requestId), asked by Recommendations.Requests.SetPreferences:no-profile#2
at the flow's settlement frontier
where
  earlier, Sessioning.current (now: time, session, subject: user), asked by Recommendations.Requests.SetPreferences
  ProfileSetting._recommendationData (user)
then
  RequestBoundary.respond (requestId, saved: true)
```

### Recommendations.Unmatching.PassBack

Authored path: `Recommendations.Unmatching.PassBack`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 100.

```reaction
when MutualMatching.unmatch (other, user)
where
  Recommending._recommendation (candidate: user, viewer: other) has (status)
  status is among ["AVAILABLE", "SEE_LATER", "INTERESTED"]
then
  Recommending.markPassed (candidate: user, viewer: other)
```

### Recommendations.Unmatching.PassForward

Authored path: `Recommendations.Unmatching.PassForward`.
- Covered by [Recommendations](../design/compositions/Recommendations.md), line 99.

```reaction
when MutualMatching.unmatch (other, user)
where
  Recommending._recommendation (candidate: other, viewer: user) has (status)
  status is among ["AVAILABLE", "SEE_LATER", "INTERESTED"]
then
  Recommending.markPassed (candidate: other, viewer: user)
```

## Endpoint input contracts

Before recording an action ask, the boundary rejects a body that is not an
object or lacks a required key. The response uses `INVALID_INPUT` and names
the path or missing key. A declared default fills an absent key. Endpoints
not listed here have no explicit input contract.

- `/about/mine` — fills `session` with "" when absent
- `/about/set` — fills `commitment` with "NONE" when absent; fills `compensation` with "NONE" when absent; fills `favorites` with [] when absent; fills `github` with "" when absent; fills `languages` with [] when absent; fills `linkedin` with "" when absent; fills `prompts` with [] when absent; fills `pronouns` with "" when absent; fills `session` with "" when absent; fills `stage` with "NONE" when absent; fills `start` with "NONE" when absent; fills `website` with "" when absent; fills `workMode` with "NONE" when absent
- `/about/set-pitch` — fills `deckLink` with "" when absent; fills `problem` with "" when absent; fills `rolesOpen` with [] when absent; fills `session` with "" when absent; fills `solution` with "" when absent; fills `teamSize` with 0 when absent; fills `traction` with "" when absent
- `/about/view` — requires `other`; fills `session` with "" when absent
- `/accounts/register` — requires `username`, `password`
- `/accounts/sign-in` — requires `username`, `password`
- `/accounts/sign-out` — fills `session` with "" when absent
- `/avatars/get` — requires `user`; fills `session` with "" when absent
- `/avatars/set` — requires `figure`, `color`; fills `session` with "" when absent
- `/chats/list` — fills `session` with "" when absent
- `/chats/messages` — requires `conversation`; fills `session` with "" when absent
- `/chats/send` — requires `conversation`, `content`; fills `session` with "" when absent
- `/matching/interested-in-you` — fills `session` with "" when absent
- `/matching/matches` — fills `session` with "" when absent
- `/matching/pass` — requires `other`; fills `session` with "" when absent
- `/matching/show-interest` — requires `other`; fills `note` with "" when absent; fills `session` with "" when absent
- `/matching/unmatch` — requires `other`; fills `session` with "" when absent
- `/notifications/dismiss` — requires `notification`; fills `session` with "" when absent
- `/notifications/list` — fills `session` with "" when absent
- `/notifications/mark-read` — requires `notification`; fills `session` with "" when absent
- `/notifications/unread` — fills `session` with "" when absent
- `/photos/add` — requires `image`; fills `caption` with "" when absent; fills `session` with "" when absent
- `/photos/add-slide` — requires `image`; fills `caption` with "" when absent; fills `session` with "" when absent
- `/photos/gallery` — requires `other`; fills `session` with "" when absent
- `/photos/my-gallery` — fills `session` with "" when absent
- `/photos/my-slides` — fills `session` with "" when absent
- `/photos/profile` — requires `user`; fills `session` with "" when absent
- `/photos/remove` — requires `photo`; fills `session` with "" when absent
- `/photos/remove-profile` — fills `session` with "" when absent
- `/photos/remove-slide` — requires `slide`; fills `session` with "" when absent
- `/photos/set-profile` — requires `image`; fills `session` with "" when absent
- `/photos/slides` — requires `other`; fills `session` with "" when absent
- `/profiles/create` — requires `role`, `name`, `university`, `major`, `graduationYear`, `skills`, `experience`, `interests`, `location`, `latitude`, `longitude`, `availability`; fills `session` with "" when absent
- `/profiles/hide` — fills `session` with "" when absent
- `/profiles/mine` — fills `session` with "" when absent
- `/profiles/publish` — fills `session` with "" when absent
- `/profiles/set-needed-skills` — requires `skills`; fills `session` with "" when absent
- `/profiles/set-pitch` — requires `pitch`; fills `session` with "" when absent
- `/profiles/set-role` — requires `role`; fills `pitch` with "" when absent; fills `session` with "" when absent
- `/profiles/update` — requires `name`, `university`, `major`, `graduationYear`, `skills`, `experience`, `interests`, `location`, `latitude`, `longitude`, `availability`; fills `session` with "" when absent
- `/profiles/view` — fills `other` with "" when absent; fills `session` with "" when absent
- `/recommendations/feed` — fills `session` with "" when absent
- `/recommendations/preferences` — fills `session` with "" when absent
- `/recommendations/return-to-feed` — requires `candidate`; fills `session` with "" when absent
- `/recommendations/saved` — fills `session` with "" when absent
- `/recommendations/see-later` — requires `candidate`; fills `session` with "" when absent
- `/recommendations/set-preferences` — requires `skills`, `interests`, `universities`; fills `availability` with null when absent; fills `distance` with null when absent; fills `session` with "" when absent
