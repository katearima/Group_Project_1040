# Summary of Issues

Each issue is classified by **level** (physical, linguistic, or conceptual) and **severity** (minor, moderate, major, or critical).

| Issue                                                                 | Cited by     | Level       | Severity        |
| --------------------------------------------------------------------- | ------------ | ----------- | --------------- |
| [Human-centric design](#human-centric-design)                         | Team & Users | Conceptual  | Moderate        |
| [Hour range](#hour-range)                                             | Team         | Conceptual  | Moderate        |
| [Too computer science centric](#too-computer-science-centric)         | Team         | Conceptual  | Minor (for now) |
| [Bug: scrolling](#bug-scrolling)                                      | Team         | Physical    | Major           |
| [Username display](#username-display)                                 | Team         | Linguistic? | Minor           |
| [Content moderation and reporting](#content-moderation-and-reporting) | Team         | Conceptual  | Moderate        |
| [Matching algorithm refinement](#matching-algorithm-refinement)       | Team & Users | Conceptual  | Minor           |
| [Unclear Button Text](#unclear-button-text)                           | Users        | Linguistic  | Minor           |
| [Navigation](#navigation)                                             | Users        | Conceptual  | Moderate        |
| [No settings page](#no-settings-page)                                 | Users        | Conceptual  | Moderate        |
| [Typography](#typography)                                             | Users        | Linguistic  | Moderate        |
| [Signup overload](#signup-overload)                                   | Team & Users | Physical    | Moderate        |
| [Save-for-later persistence](#save-for-later-persistence)             | Team & Users | Conceptual  | Moderate        |
| [Undo](#undo)                                                         | Team & Users | Conceptual  | Minor           |
| [No confirmation before becoming a founder](#no-confirmation-before-becoming-a-founder) | Users | Conceptual | Moderate |
| [Needs enough people using it](#needs-enough-people-using-it)         | Users        | Conceptual  | Moderate        |
| [The Both role at sign-up](#the-both-role-at-sign-up)                 | Users & Team | Conceptual  | Major           |
| [Unclear sign-up and profile fields](#unclear-sign-up-and-profile-fields) | Users    | Linguistic  | Moderate        |
| [Publish button looks like an error](#publish-button-looks-like-an-error) | Users    | Linguistic  | Moderate        |
| [No undo on Discover](#no-undo-on-discover)                           | Users        | Conceptual  | Moderate        |
| [Hidden favorite categories](#hidden-favorite-categories)             | Users        | Physical    | Minor           |
| [Limited "What I'm looking for" options](#limited-what-im-looking-for-options) | Users | Conceptual | Minor        |
| [Messaging before a match](#messaging-before-a-match)                 | Users        | Conceptual  | Minor           |
| [Notes on saved profiles](#notes-on-saved-profiles)                   | Users        | Conceptual  | Minor           |

The end of this page also lists [what worked](#what-worked) in the sessions and [what we could not test](#what-we-could-not-test).

## Issues we identified ourselves

### Human-centric design

**Level:** Conceptual · **Severity:** Moderate

Right now, a user's profile is focused quite heavily on their technical skills, technical experience, and technical interests. While this is the necessary information builders and founders need to evaluate matching, the emphasis on technical qualifications establishes a tone that is too formal for what we envisioned and risks the potential of unhealthy comparison.

To make the app even more human-centric, and to let our users know they don't need to be "qualified" to explore the social connections we intend to foster, we discussed expanding upon the personalized, casual aspects of a user's profile. This could be more avatar work, or options to visually decorate how your profile appears to others.

The interface itself adds to this. It is a lot less colorful than our [visual study](../documentation/design-notes.md), which risks it feeling like it lacks personality. We would like to experiment with more variety in accent and icon colors, so that MatchUP feels more like the dating app we advertised it as.

### Hour range

**Level:** Conceptual · **Severity:** Moderate

Currently, a user is required to enter an hour range to publish their profile and begin matching. We think this would be better served as an optional field, as it raises the barrier of entry to MatchUP and risks being too specific. A college freshman or sophomore looking to get a foot in the door may not have a good estimate of their working hours, and it may scare them off.

To address this issue, we would either remove this field entirely or make it optional.

### Too computer science centric

**Level:** Conceptual · **Severity:** Minor (for now)

Currently, our user base and our list of recommended features show a bias towards EECS. This is reasonable for our MVP given we, the developers, are EECS students, and this is our comfort zone.

In the future, we would like to broaden our scope to be more inclusive, and make aspiring builders from other walks of life feel equally supported by and qualified to participate in MatchUP. Concretely, we would publicize our app and encourage users from other fields of study to create profiles, then we can refine our backend to extract common skills and interests from their profiles and bundle them as recommendations for new users.

### Bug: scrolling

**Level:** Physical · **Severity:** Major

Bugs are major issues that are also easy to resolve. We noticed a UI bug where sometimes, on the Discover page, when scrolling down to view a potential match's full profile description, the sticky-on-top glitches. The fix is in the frontend implementation and should be easy.

### Username display

**Level:** Linguistic? · **Severity:** Minor

Currently, a user's username is displayed as part of their profile during matching. We will consider obscuring this in case the username contains a last name.

### Content moderation and reporting

**Level:** Conceptual · **Severity:** Moderate

Every social media app has to address this sooner or later. We did not have the time to do so in the short month that we had for an MVP, but anywhere text is shared publicly online by users, content moderation is in question.

The first change we would want to make to achieve this is a Reporting concept, allowing users to report other users and/or text messages. Then we would discuss among ourselves what approach to take to sustainably moderate content, whether that be through LLM assistance, by ourselves, or by establishing a formal system to recruit and assign moderators from our user base. Content moderation is itself a widely complicated, human matter, and the careful thinking it warrants means this would be a long-term task.

### Matching algorithm refinement

**Level:** Conceptual · **Severity:** Minor

There is always room to improve on the matching accuracy, but we won't be able to nail down the specifics until we have a large enough user base. It would be nice if the algorithm could offer greater fidelity by allowing certain fields to be filled with "any", or allow multi-select for preferences.

## Issues identified by our users

### Human-centric design

Corroborates the same issue we identified. The first participant suggested more detailed profile descriptions to make interactions feel more personal. The second participant showed the direction is worth it: they liked seeing people's interests and profile pictures, because it helped them understand who they might work with beyond technical ability.

### Unclear Button Text

**Level:** Linguistic · **Severity:** Minor

The first participant did not immediately understand the difference between Skip and Save on Discover, although she read Pass correctly as rejecting someone. Also, when asked to return to a profile she had saved, she first looked under Matches: she knew what she wanted to do but not where to do it (a gulf of execution). The Zoom overlay partly covered the Saved for later button, which may have added to this.

The second participant, by contrast, understood Pass, Skip, Save and Show Interest without any explanation, so the labels work for some people but not everyone.

The third participant was also confused at first about how Skip differs from Pass. Skipping doesn't make the queue smaller, and nothing tells you when the queue has looped back to people you skipped.

We would fix this in three ways:

- **Clearer button labels.** Reword Skip, Save, and Pass so each one says what happens to the person, and look at how dating apps with similar choices label theirs.
- **Help in context.** Add tooltips or small info buttons that explain each choice at the moment someone is deciding whether to press it. This could also help with navigation.
- **Show when the queue loops.** Tell people when they reach the end of the queue and are seeing skipped profiles again.

Furthermore, another user noted that when the publish button is disabled after clicking, the symbol on hovering gives the impression that something has gone wrong, rather than that the action is still in progress. Replacing the "do not enter" symbol with a "loading" symbol would likely help.

### Navigation

**Level:** Conceptual · **Severity:** Moderate

The second participant had difficulty finding the interface to complete a task twice. The first time, when asked to become a builder, they looked under the Basics section and not the Roles section. Secondly, while writing their startup pitch, they were not sure where to put more information about the startup and needed some guidance to find the remaining pitch sections. They said the existing fields were enough to communicate their idea, so the problem was finding the sections, not missing fields. In both cases the section names were not intuitive enough. The Zoom overlay also contributed to the confusion over the Role section.

The third participant also found the Role tab very unintuitive.

We would fix this in two ways:

- **Fewer places to look.** Merge the Role section into Basics, so a person's role sits with the rest of their core details.
- **Show the whole pitch at once.** Put every part of the pitch on one page, or list the parts of a complete pitch as a checklist, so founders can see what is left to fill in.

### No settings page

**Level:** Conceptual · **Severity:** Moderate

Publishing and unpublishing a profile confused the first participant. During the debrief, she said she expected to find profile visibility under privacy settings, which suggests the words "publish" and "unpublish" do not match how people think about who can see them. This also points to a larger gap: MatchUP has no settings page. Controls that are about the account rather than the profile, such as who can see you, sit among the profile sections, where people do not think to look for them.

The third participant had the same trouble: the Unpublish profile button is only on the overview, not on any other tab, so someone might come across it by chance but not find it when they go looking for it.

To fix this, we would add a separate Settings tab and move every control that is not about the profile itself there, starting with profile visibility.

### Typography

**Level:** Linguistic · **Severity:** Moderate

In a brief, informal conversation, one user commented that the panel headings might be too small and don't guide the eye well. There are a lot of things to look at on each page, and not enough of them are emphasized to show what matters most.

The facilitator of the third session came away with the same view: there is a lot of room to improve the visual design and layout.

### Signup overload

**Level:** Physical · **Severity:** Moderate

The "Both" account type has far too many options on signing up, many of which feel contradictory or overlapping. It may be better to relegate it to an account type elevation/promotion after account creation, rather than allowing it during the account creation process.

### Save-for-later persistence

**Level:** Conceptual · **Severity:** Moderate

It's quite unclear that "save for later" does not persist between sessions. It would be nice if it was more stateful and tied to one's account. In addition, it would be nice if it had more features for keeping track of potential matches, like a notes field and an ability to reorder saved profiles.

### Undo

**Level:** Conceptual · **Severity:** Minor

It would be nice if there was a button to quickly undo skips, passes, saves, and matches. Misclicks are easy and common.

### No confirmation before becoming a founder

**Level:** Conceptual · **Severity:** Moderate

The first participant found adding the founder role almost too easy. Becoming both a builder and a founder cannot be undone, so she expected the app to ask her to confirm before committing to the change.

To fix this, we would add a confirmation step that says the change is permanent before it is saved.

### Needs enough people using it

**Level:** Conceptual · **Severity:** Moderate

The first participant said she would use MatchUP in real life, but only if enough people were using it. Matching is only as good as the pool of people to match with, so the app's value depends on reaching enough students when it launches.

### The Both role at sign-up

**Level:** Conceptual · **Severity:** Major

The third participant signed up as Both and found it very confusing. Both asks for far more fields at sign-up than Builder or Founder, which felt overwhelming. Afterwards they wanted to switch away from Both but couldn't, because the change is permanent. The facilitator was also unsure how "What I'm looking for" and the matching preferences apply to someone who is Both, and why matching preferences are separate from creating the profile at all.

To fix this, we would stop offering Both at sign-up. Everyone would start as a Builder or a Founder, and becoming Both would be a deliberate upgrade later, with the confirmation step described in [No confirmation before becoming a founder](#no-confirmation-before-becoming-a-founder).

### Unclear sign-up and profile fields

**Level:** Linguistic · **Severity:** Moderate

On sign-up, the third participant typed their email into the username field. The error that followed made them think their password wasn't complex enough. Later, while creating their profile, they entered a location in the university field.

To fix this, we would label the username field clearly (for example "Username, not your email"), make the error say which field is wrong and why, and give the university field a placeholder or a list to pick from.

### Publish button looks like an error

**Level:** Linguistic · **Severity:** Moderate

After the third participant pressed Publish, a "do not enter" symbol appeared on the button while the request was still running. It made them think publishing had failed, not that it was in progress.

To fix this, we would show a spinner or "Publishing…" on the button while it works, instead of the not-allowed symbol.

### No undo on Discover

**Level:** Conceptual · **Severity:** Moderate

The third participant skipped a profile by accident and wished they could go back. An undo would help even more for Pass and Show Interest, which are permanent.

To fix this, we would show an Undo option for a few seconds after each choice on Discover.

### Hidden favorite categories

**Level:** Physical · **Severity:** Minor

When choosing favorites under About you, the third participant didn't notice that each category (song, artist, movie) is a dropdown they could change. They kept the three defaults and left song blank without looking at the other options.

To fix this, we would make the category look clickable, for example by showing the categories as chips to choose from.

### Limited "What I'm looking for" options

**Level:** Conceptual · **Severity:** Minor

The third participant wanted an "Any" option under What I'm looking for. The facilitator suggested going further and letting people choose more than one option.

To fix this, we would add "Any" and allow several choices.

### Messaging before a match

**Level:** Conceptual · **Severity:** Minor

The third participant wanted to "cold pitch": send a message to someone they really like before that person is interested back. Today a conversation opens only after a mutual match, which is deliberate, so nobody gets unwanted messages.

A possible middle ground is letting people attach a short note when they show interest, which the other person sees with the interest notification.

### Notes on saved profiles

**Level:** Conceptual · **Severity:** Minor

The third participant said Saved for later would be more useful with space for notes, and perhaps a way to reorder or rank saved profiles. This shows they expect saved profiles to last across visits, which they already do.

To fix this, we would add a private note to each saved profile and let people reorder the list.

## What worked

- **Signing up was easy.** The first participant named creating an account as one of the easiest parts, and the second found it easy to fill in their personal information and browse teammates. The third had some trouble with the sign-up fields (see [Unclear sign-up and profile fields](#unclear-sign-up-and-profile-fields)).
- **Easy to use without help.** The third participant found the app fairly intuitive and used it without direct instruction, only rarely confused.
- **One person at a time.** The third participant liked reviewing people one at a time on Discover, instead of facing too much information at once.
- **It felt human.** The first two participants said MatchUP felt more personal than applying for a job or using a job platform, because they were connecting with a person.
- **Matching on more than skills.** The second participant weighed personal interests as well as technical skills, and saved someone without JavaScript experience who was interested in backend development and sustainability. This is the behavior we designed for.
- **People would use it.** The first participant would use MatchUP if enough people did, and the second would use it over Slack or group chats to find teammates.

## What we could not test

- **Messaging and unmatching:** no mutual match happened in the first two sessions. Neither participant had their own laptop, so both sessions ran on ours, and it was hard for us to control the matching from the other side at the same time. Unmatching needs a match first.
- **Uploading pitch slides:** the second participant didn't have the slide files during the session.
- We still discussed each of these tasks with the participants, even though they couldn't complete them in the app.
- **The Zoom overlay** partly covered parts of the interface in the first two sessions, so some of the navigation trouble may come from the study setup rather than the app.
