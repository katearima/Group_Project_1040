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
| [Matching algorithm refinement](#matching-algorithm-refinement)       | Team         | Conceptual  | Minor           |
| [Unclear Button Text](#unclear-button-text)                           | Users        | Linguistic  | Minor           |
| [Navigation](#navigation)                                             | Users        | Conceptual  | Moderate        |
| [No settings page](#no-settings-page)                                 | Users        | Conceptual  | Moderate        |
| [Typography](#typography)                                             | Users        | Linguistic  | Moderate        |
| [No confirmation before becoming a founder](#no-confirmation-before-becoming-a-founder) | Users | Conceptual | Moderate |
| [Needs enough people using it](#needs-enough-people-using-it)         | Users        | Conceptual  | Moderate        |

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

There is always room to improve on the matching accuracy, but we won't be able to nail down the specifics until we have a large enough user base.

## Issues identified by our users

### Human-centric design

Corroborates the same issue we identified. The first participant suggested more detailed profile descriptions to make interactions feel more personal. The second participant showed the direction is worth it: they liked seeing people's interests and profile pictures, because it helped them understand who they might work with beyond technical ability.

### Unclear Button Text

**Level:** Linguistic · **Severity:** Minor

The first participant did not immediately understand the difference between Skip and Save on Discover, although she read Pass correctly as rejecting someone. Also, when asked to return to a profile she had saved, she first looked under Matches: she knew what she wanted to do but not where to do it (a gulf of execution). The Zoom overlay partly covered the Saved for later button, which may have added to this.

The second participant, by contrast, understood Pass, Skip, Save and Show Interest without any explanation, so the labels work for some people but not everyone.

We would fix this in two ways:

- **Clearer button labels.** Reword Skip, Save, and Pass so each one says what happens to the person, and look at how dating apps with similar choices label theirs.
- **Help in context.** Add tooltips or small info buttons that explain each choice at the moment someone is deciding whether to press it. This could also help with navigation.

### Navigation

**Level:** Conceptual · **Severity:** Moderate

The second participant had difficulty finding the interface to complete a task twice. The first time, when asked to become a builder, they looked under the Basics section and not the Roles section. Secondly, while writing their startup pitch, they were not sure where to put more information about the startup and needed some guidance to find the remaining pitch sections. They said the existing fields were enough to communicate their idea, so the problem was finding the sections, not missing fields. In both cases the section names were not intuitive enough. The Zoom overlay also contributed to the confusion over the Role section.

We would fix this in two ways:

- **Fewer places to look.** Merge the Role section into Basics, so a person's role sits with the rest of their core details.
- **Show the whole pitch at once.** Put every part of the pitch on one page, or list the parts of a complete pitch as a checklist, so founders can see what is left to fill in.

### No settings page

**Level:** Conceptual · **Severity:** Moderate

Publishing and unpublishing a profile confused the first participant. During the debrief, she said she expected to find profile visibility under privacy settings, which suggests the words "publish" and "unpublish" do not match how people think about who can see them. This also points to a larger gap: MatchUP has no settings page. Controls that are about the account rather than the profile, such as who can see you, sit among the profile sections, where people do not think to look for them.

To fix this, we would add a separate Settings tab and move every control that is not about the profile itself there, starting with profile visibility.

### Typography

**Level:** Linguistic · **Severity:** Moderate

In a brief, informal conversation, one user commented that the panel headings might be too small and don't guide the eye well. There are a lot of things to look at on each page, and not enough of them are emphasized to show what matters most.

### No confirmation before becoming a founder

**Level:** Conceptual · **Severity:** Moderate

The first participant found adding the founder role almost too easy. Becoming both a builder and a founder cannot be undone, so she expected the app to ask her to confirm before committing to the change.

To fix this, we would add a confirmation step that says the change is permanent before it is saved.

### Needs enough people using it

**Level:** Conceptual · **Severity:** Moderate

The first participant said she would use MatchUP in real life, but only if enough people were using it. Matching is only as good as the pool of people to match with, so the app's value depends on reaching enough students when it launches.

## What worked

- **Signing up was easy.** The first participant named creating an account as one of the easiest parts, and the second found it easy to fill in their personal information and browse teammates.
- **It felt human.** Both participants said MatchUP felt more personal than applying for a job or using a job platform, because they were connecting with a person.
- **Matching on more than skills.** The second participant weighed personal interests as well as technical skills, and saved someone without JavaScript experience who was interested in backend development and sustainability. This is the behavior we designed for.
- **People would use it.** The first participant would use MatchUP if enough people did, and the second would use it over Slack or group chats to find teammates.

## What we could not test

- **Messaging and unmatching:** no mutual match happened in either session. Neither participant had their own laptop, so both sessions ran on ours, and it was hard for us to control the matching from the other side at the same time. Unmatching needs a match first.
- **Uploading pitch slides:** the second participant didn't have the slide files during the session.
- We still discussed each of these tasks with the participants, even though they couldn't complete them in the app.
- **The Zoom overlay** partly covered parts of the interface in both sessions, so some of the navigation trouble may come from the study setup rather than the app.
