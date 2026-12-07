# Summary of Issues

Each issue is classified by **level** (physical, linguistic, or conceptual) and **severity** (minor, moderate, major, or critical).

| Issue                                                                 | Source | Level       | Severity        |
| --------------------------------------------------------------------- | ------ | ----------- | --------------- |
| [Human-centric design](#human-centric-design)                         | Team   | Conceptual  | Moderate        |
| [Hour range](#hour-range)                                             | Team   | Conceptual  | Moderate        |
| [Too computer science centric](#too-computer-science-centric)         | Team   | Conceptual  | Minor (for now) |
| [Bug: scrolling](#bug-scrolling)                                      | Team   | Physical    | Major           |
| [Username display](#username-display)                                 | Team   | Linguistic? | Minor           |
| [Content moderation and reporting](#content-moderation-and-reporting) | Team   | Conceptual  | Moderate        |
| [Matching algorithm refinement](#matching-algorithm-refinement)       | Team   | Conceptual  | Minor           |

## Issues we identified ourselves

### Human-centric design

**Level:** Conceptual · **Severity:** Moderate

Right now, a user's profile is focused quite heavily on their technical skills, technical experience, and technical interests. While this is the necessary information builders and founders need to evaluate matching, the emphasis on technical qualifications establishes a tone that is too formal for what we envisioned and risks the potential of unhealthy comparison.

To make the app even more human-centric, and to let our users know they don't need to be "qualified" to explore the social connections we intend to foster, we discussed expanding upon the personalized, casual aspects of a user's profile. This could be more avatar work, or options to visually decorate how your profile appears to others.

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

_To be written._
