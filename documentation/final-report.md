# MatchUP: building a matchmaker for student startup teams

*Fidan Huseynova, Ketevan Peranidze, Silk Yu and Raleigh Berman · 6.1040 Software Design, MIT, Fall 2026 · [Live app](https://matchmaker.mit-sdg.dev/)*

## The problem: the right teammate is one T stop away

Our domain is how university students in the Boston area form early-stage startup teams. Before anyone writes code or raises money, a student with an idea has to find people to build it with, and students who want to join a startup have to find an idea worth joining. Two fictional students show where this goes wrong.

**Keti**, at MIT, would rather join a startup than take a big-tech internship. Her school's listing board shows a long list of ventures, most with only a name, a tag and a line of text, and nothing says which teams need someone like her. After a dozen listings she settles for one that seems "good enough", or gives up. This is **choice overload**.

**Bumba**, at BU, is building the kind of data tool Keti cares about and needs her skills. But clubs, pitch nights and listing boards are run school by school, so they never meet, even though Boston has [44 colleges](https://en.wikipedia.org/wiki/List_of_colleges_and_universities_in_metropolitan_Boston) within a few miles of each other. These are **university silos**. Bumba also faces **buried ideas**: his pitch is one of hundreds sorted by date, and the people who would care about it never see it. The stakes are real. In one study of 10,000 founders, [65% of high-potential startups failed because of co-founder conflict](https://money.cnn.com/2014/02/24/smallbusiness/startups-entrepreneur-cofounder). Who you start with matters. No app can promise that two people will work well together, but it can give students a bigger pool to choose from and enough information to choose well instead of settling.

## The design: a dating app, but for co-founders

In MatchUP, **founders** describe their idea and the skills they need, **builders** describe what they can do and what they care about, and some people are **both**. Everyone sees a feed of people ranked by fit, one person at a time. You can show interest or pass. When two people show interest in each other, it's a match and a private chat opens. Each choice answers one of the bad situations:

- **A ranked feed** answers choice overload. The score combines skills, interests, weekly hours, distance and university.
- **One feed across schools** answers silos: Keti sees Bumba. University counts only if *you* choose to prefer certain schools, so no school earns points for its reputation.
- **Ranking by fit, not by date** keeps a good pitch from getting buried.

Two choices were about trust. Interest is visible, as on Hinge: the other person is told and can answer, because knowing that someone already wants to work with you matters. And chat opens only after a mutual match, so nobody receives messages they didn't ask for.

**What the score can't tell you.** The match percentage measures overlap in what people say about themselves: skills, interests, hours and location. It can't tell whether two people will trust each other or agree on how to split the work, which is where co-founder conflict starts. So MatchUP supports that judgment instead of making it. Profiles show prompts and a pitch, not only a skill list, both people must opt in, and they can talk privately before committing to anything.

We built the app with *concept design*, the method our course teaches. Each feature is a **concept**, a small unit with one purpose and its own data, and no concept calls another. Separate rules called **reactions** connect them. For example, "when interest is mutual, open a conversation" links matching to chatting. Each piece stays small enough to test on its own.

### How the design changed

- **Skills count most.** At first, every factor counted equally, and people who shared a hobby outranked people who could build the product. Skills now make up 45% of the score. Founders list the skills they *need*, and a related skill earns half credit, so knowing Vue is half a match for React.
- **Five concepts became ten.** When we tried the first version ourselves, a username and a percentage weren't enough to decide on someone. We added three small concepts, for avatars, photos and pitch slides, and personal details, rather than overloading the profile.
- **Designing against bias.** Others see a short name ("Lena O."), never a full last name. Avatars are line-art headshots in colors no human skin has, so an avatar can't signal race. We got there on the third try, after planet textures and emoji.
- **"See later" became Save and Skip.** Save keeps someone in a list across visits, Skip moves them to the back of today's queue, and Pass is permanent.

## The final implementation

MatchUP is a TypeScript app built on the course's sync-engine framework, which checks the code against our written concept specifications. It stores data in MongoDB and has a Vue frontend. It is deployed at **[matchmaker.mit-sdg.dev](https://matchmaker.mit-sdg.dev/)** with 35 fictional students to meet, and 371 automated tests cover every concept and endpoint. Discover shows one full profile at a time, with the reasons for the match built only from public information.

![Discover, seen by a builder: Daniel's profile with an 83% fit, the reasons for it, and the action bar](report-images/discover.png)

*Discover, seen by a builder. Daniel needs a backend engineer, and the highlighted reasons explain the 83% fit.*

One bug taught us why testing for what *shouldn't* change matters. Our first server check on Show Interest read the list of eligible people too late in the request, so asking to show interest in a user who didn't exist showed interest in *someone else*. A test checking that nobody else's data changed caught it.

## What the user study revealed

Three Boston-area students from outside the class tested the deployed app in recorded sessions, one as a builder, one as a founder and one as both. Their tasks covered building a profile, choosing in Discover, messaging a match and unmatching. All three found it easy to pick up, and two said it felt more personal than a job platform. The founder saved a builder who had no JavaScript experience because of their interest in backend work and sustainability, the kind of judgment beyond skills that we hoped profiles would support.

Combined with problems the team spotted, the sessions produced 22 issues, each rated by severity. The most serious ones, and what we changed:

- **The Both role was a trap.** One participant chose Both, found it overwhelming, and couldn't switch back, because the change was permanent. Now **roles are reversible**. Founder and Builder are two toggle buttons, and picking both means Both. Becoming a builder hides your pitch instead of deleting it.
- **A busy button looked broken.** While Publish was working, the button faded and showed a "not allowed" cursor, so the participant thought it had failed. Now a button that is waiting shows a spinner and a verb ("Publishing…").
- **Visibility was hard to find.** "Unpublish" didn't match how people think about privacy. A new **Visibility** page says whether you are visible, and "Unpublish" became **Hide my profile**.
- **Sign-up fields were misread.** A participant typed an email as their username. Each error now appears under its own field ("That looks like an email…").
- **People wanted to "cold pitch."** Instead of opening chat to strangers, Show interest can now carry a note of up to 200 characters.

![The new Role page, with Founder and Builder toggles, and the new Visibility page](report-images/role-and-visibility.png)

*Two fixes from the study: the reversible role picker and the Visibility page.*

All of these changes are live. The details are in [user-study/fixes.md](../user-study/fixes.md).

## What's left

A separate Settings page, an undo on Discover and clearer Skip and Save labels are still open. The biggest gap is moderation: photos and notes aren't reviewed yet. We also haven't shown that teams formed on MatchUP last longer than teams formed through a listing board. That would mean following real teams for months. And our first participant said she would use MatchUP only if enough other students did. A matchmaker is only as good as its pool, so Keti finds her Bumba only once enough Boston students sign up.
