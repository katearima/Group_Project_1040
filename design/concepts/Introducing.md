# Introducing

## Purpose

Let each person say more about who they are and what they want, beyond what matching uses:
pronouns, languages, links to their work, short answers to prompts, up to three favorite
things (a song, a food, an artist), what kind of
commitment, work mode, and compensation they are looking for, and, for someone with a startup,
the details of their pitch. An introduction helps two people decide whether to talk;
it never changes who is recommended to whom.

## Principle

Keti has no introduction yet. She writes one: pronouns "she/her", languages "English" and
"Georgian", her GitHub https://github.com/keti, an answer to "Ask me about…" ("robot arms"),
and that she is looking for a part-time commitment starting this semester on a prototype.
Anyone who reads her introduction gets exactly that. Later she replaces it with one that
also answers "My ideal teammate…" and names her favorite song ("Can't Tell Me Nothing"), food
("khinkali"), and artist ("Kanye West"); the earlier answers she left out are gone. Bumba tries to
give http://example.com as his LinkedIn and to answer "Ask me about…" twice; both attempts
are refused, and his introduction stays as it was. Bumba then describes his startup: the
problem, his solution, his traction so far, a team of 2, the roles he is hiring for ("iOS
engineer"), and a link to his deck. Writing these pitch details keeps the rest of his
introduction, and writing his introduction later keeps his pitch details.

## Types

```types
external User
  The opaque identity of the person an introduction belongs to.
opaque Entries
  A finite list of text entries, such as languages, exactly as supplied.
opaque PromptId
  The id of one prompt from the fixed prompt catalogue, such as ask-me-about or ideal-teammate.
opaque PromptAnswers
  A list of up to three pairs of a PromptId and an answer String.
opaque FavoriteId
  The id of one favorite category from the fixed favorites catalogue, such as song, food, or artist.
opaque FavoriteAnswers
  A list of up to three pairs of a FavoriteId and an answer String, in the order the person chose them.
Commitment is NONE or SIDE_PROJECT or PART_TIME or FULL_TIME
  How much time the person wants to give; NONE means not stated.
StartTime is NONE or NOW or THIS_SEMESTER or NEXT_SEMESTER or SUMMER
  When the person can start; NONE means not stated.
Stage is NONE or IDEA or PROTOTYPE or LAUNCHED
  The startup stage the person has or wants to join; NONE means not stated.
WorkMode is NONE or IN_PERSON or HYBRID or REMOTE
  How the person wants to work together; NONE means not stated.
Compensation is NONE or EQUITY or PAID or UNPAID or CREDIT or OPEN
  What the person offers or expects in return for the work (CREDIT is class credit or a UROP); NONE means not stated.
```

## State

```state
a set of Introductions with
  a unique owner User
  a pronouns String
  a languages Entries
  a linkedin String
  a github String
  a website String
  a prompts PromptAnswers
  a favorites FavoriteAnswers
  a commitment Commitment
  a start StartTime
  a stage Stage
  a workMode WorkMode
  a compensation Compensation
  a problem String
  a solution String
  a traction String
  a teamSize Number
  a rolesOpen Entries
  a deckLink String

Rule: A User has at most one Introduction.
Rule: pronouns has at most 30 characters; languages has at most 8 entries, each nonempty after trimming and at most 40 characters.
Rule: linkedin, github, and website are each empty or an https URL of at most 200 characters; a nonempty linkedin is on linkedin.com or a subdomain of it, and a nonempty github is on github.com.
Rule: prompts has at most 3 pairs, each PromptId from the catalogue and used at most once, each answer nonempty after trimming and at most 300 characters.
Rule: favorites has at most 3 pairs, each FavoriteId from the catalogue and used at most once, each answer nonempty after trimming and at most 80 characters. Favorites are display only, like the rest of an introduction.
Rule: problem, solution, and traction each have at most 400 characters; teamSize is a whole number from 0 to 50, where 0 means not stated; rolesOpen has at most 4 entries, each nonempty after trimming and at most 40 characters; deckLink is empty or an https URL of at most 200 characters.
Rule: problem, solution, traction, teamSize, rolesOpen, and deckLink are the pitch details; the other fields are the introduction proper. Each is written by its own action, which keeps the other part.
Rule: Introductions saved before a field existed read it as not stated.
Rule: Empty text means not stated.
```

## Actions

```actions
setIntroduction (user: User, pronouns: String, languages: Entries, linkedin: String, github: String, website: String, prompts: PromptAnswers, favorites: FavoriteAnswers, commitment: Commitment, start: StartTime, stage: Stage, workMode: WorkMode, compensation: Compensation) : returns ()
  where any field breaks a rule of Introductions
  then
    refuses INVALID_INTRODUCTION "Check your introduction: links must be https, prompts and favorites can't repeat, and answers must fit."
  where every field follows the rules of Introductions
  then
    set the Introduction with owner user to every supplied field, text trimmed, creating it with no pitch details if user has none
    keep its pitch details unchanged
    returns

setPitchDetails (user: User, problem: String, solution: String, traction: String, teamSize: Number, rolesOpen: Entries, deckLink: String) : returns ()
  where any field breaks a rule of Introductions
  then
    refuses INVALID_PITCH_DETAILS "Check your pitch: each answer must fit, list at most 4 roles, and the deck link must be https."
  where every field follows the rules of Introductions
  then
    set the pitch details of the Introduction with owner user to the supplied fields, text trimmed, creating it with nothing else stated if user has none
    keep the rest of its introduction unchanged
    returns
```

## Queries

```queries
_getIntroduction (user: User) : optional (pronouns: String, languages: Entries, linkedin: String, github: String, website: String, prompts: PromptAnswers, favorites: FavoriteAnswers, commitment: Commitment, start: StartTime, stage: Stage, workMode: WorkMode, compensation: Compensation, problem: String, solution: String, traction: String, teamSize: Number, rolesOpen: Entries, deckLink: String)
  answers every field of the Introduction whose owner is user
  answers no row when user has no Introduction, including for an unknown user
```
