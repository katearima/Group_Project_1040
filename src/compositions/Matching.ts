import { endpoint, receive, respond } from "@mit-sdg/sync-engine/boundary";
import { compute, each, former, is, no, now, where } from "@mit-sdg/sync-engine/language";
import { applicationConceptSet, concepts } from "../concepts.ts";

const { MutualMatching, Notifying, ProfileSetting, Recommending, Sessioning } = concepts;
const { matchesLink, messagePreview, profileLink } = applicationConceptSet.computations;

const MATCH_MESSAGE = "It's a match!";
const INTEREST_MESSAGE = "Someone is interested in you!";

const ShowInterest = endpoint(
  "/matching/show-interest",
  ({ session, other, note, user, time, matched, userLink, otherLink, profile, preview }) => {
    // The guard: the other person is a published profile the session user could meet, or has
    // already shown interest in the session user (answering is allowed even after they unpublish).
    // It is read at the first stage, where the request itself binds `other`, so the candidate read
    // can only confirm that person. Sessioning `_active` names the session user for the read;
    // `current` then checks the session as usual. A request matching neither branch, including one
    // with an invalid session, is answered by ShowInterestUnavailable.
    const active = Sessioning._active({ session, now: time }).is({ subject: user });
    const candidate = ProfileSetting._visibleCandidates({ user }).is({ candidate: other });
    const incoming = MutualMatching._decision({ from: other, to: user }).is({ status: "INTERESTED" });
    // A role change since that interest can make the pair two builders, who never meet.
    const incompatible = ProfileSetting._incompatibleCandidates({ user }).is({ candidate: other });
    return receive({ session, other, note })
      .then(
        where(now(time), active, candidate)
          .then(Sessioning.current({ session, now: time }).responds({ subject: user }))
          .named("visible-candidate"),
        where(now(time), active, no(candidate), incoming, no(incompatible))
          .then(Sessioning.current({ session, now: time }).responds({ subject: user }))
          .named("answering-interest"),
      )
      .then(MutualMatching.showInterest({ from: user, to: other, note }).responds({ matched }))
      // Reaction 7 opens the conversation inside this flow; answer after it has run.
      .afterFlowSettles()
      .then(
        // Reaction 8, first notification: the session user learns of the match.
        where(is.among(matched, [true]), compute(matchesLink, { user }, userLink))
          .then(
            Notifying.notify({
              recipient: user,
              actor: other,
              message: MATCH_MESSAGE,
              preview: "",
              link: userLink,
              createdAt: time,
            }).responds({}),
          )
          .named("match-notifies-session-user"),
        // Reaction 6: interest without a match notifies the other person (naming the sender) unless
        // they passed. The sender's note, shortened like a chat preview, rides along as the preview.
        where(
          is.among(matched, [false]),
          no(MutualMatching._decision({ from: other, to: user }).is({ status: "PASSED" })),
          compute(profileLink, { user }, profile),
          compute(messagePreview, { content: note }, preview),
        )
          .then(
            Notifying.notify({
              recipient: other,
              actor: user,
              message: INTEREST_MESSAGE,
              preview,
              link: profile,
              createdAt: time,
            }).responds({}),
          )
          .then(respond({ matched }))
          .named("interest-notifies-other"),
        where(
          is.among(matched, [false]),
          MutualMatching._decision({ from: other, to: user }).is({ status: "PASSED" }),
        )
          .then(respond({ matched }))
          .named("interest-after-pass"),
      )
      // Reaction 8, second notification: the other person learns of the match, with the note as preview.
      .then(
        where(
          is.among(matched, [true]),
          compute(matchesLink, { user: other }, otherLink),
          compute(messagePreview, { content: note }, preview),
        ).then(
          Notifying.notify({
            recipient: other,
            actor: user,
            message: MATCH_MESSAGE,
            preview,
            link: otherLink,
            createdAt: time,
          }).responds({}),
        ),
      )
      .then(respond({ matched }));
  },
  { input: { required: ["other"], defaults: { session: "", note: "" } } },
);

/**
 * Show Interest in someone who is neither a candidate nor waiting on the session user, or who is
 * waiting but whose role no longer fits (two builders).
 */
const ShowInterestUnavailable = endpoint(
  "/matching/show-interest",
  ({ session, other, user, time }) => {
    const candidate = ProfileSetting._visibleCandidates({ user }).is({ candidate: other });
    const incoming = MutualMatching._decision({ from: other, to: user }).is({ status: "INTERESTED" });
    const incompatible = ProfileSetting._incompatibleCandidates({ user }).is({ candidate: other });
    return receive({ session, other })
      .then(where(now(time)).then(Sessioning.current({ session, now: time }).responds({ subject: user })))
      .then(
        where(no(candidate), no(incoming)).then(respond({ error: "NO_PROFILE" })).named("not-available"),
        where(no(candidate), incoming, incompatible)
          .then(respond({ error: "NO_PROFILE" }))
          .named("incompatible-interest"),
      );
  },
);

const Pass = endpoint(
  "/matching/pass",
  ({ session, other, user, time }) => {
    const incoming = MutualMatching._decision({ from: other, to: user }).is({ status: "INTERESTED" });
    const recommended = Recommending._recommendation({ viewer: user, candidate: other });
    return receive({ session, other })
      .then(where(now(time)).then(Sessioning.current({ session, now: time }).responds({ subject: user })))
      .then(
        where(incoming)
          .then(MutualMatching.pass({ from: user, to: other }).responds({}))
          .named("incoming-interest"),
        where(no(incoming), recommended)
          .then(MutualMatching.pass({ from: user, to: other }).responds({}))
          .named("from-recommendation"),
        where(no(incoming), no(recommended))
          .then(respond({ error: "NO_INCOMING_INTEREST" }))
          .named("no-incoming-interest"),
      )
      // Reaction 5 marks the recommendation PASSED inside this flow; answer after it has run.
      .afterFlowSettles()
      .then(
        where(incoming).then(respond({ passed: true })).named("passed-incoming"),
        where(no(incoming), recommended).then(respond({ passed: true })).named("passed-recommended"),
      );
  },
  { input: { required: ["other"], defaults: { session: "" } } },
);

const Unmatch = endpoint(
  "/matching/unmatch",
  ({ session, other, user, time }) =>
    receive({ session, other })
      .then(where(now(time)).then(Sessioning.current({ session, now: time }).responds({ subject: user })))
      .then(MutualMatching.unmatch({ user, other }).responds({}))
      // Reaction 10 closes the conversation inside this flow; answer after it has run.
      .afterFlowSettles()
      .then(respond({ unmatched: true })),
  { input: { required: ["other"], defaults: { session: "" } } },
);

/** People whose role no longer fits (two builders) are left out: they could not be answered. */
const InterestedInYouRows = former("the users interested in (user)", ({ user }, { from, note }) =>
  each(MutualMatching._getInterestedInYou({ user }).is({ from, note }))
    .where(no(ProfileSetting._incompatibleCandidates({ user }).is({ candidate: from })))
    .form({ user: from, note }),
);

const MatchRows = former("the matches of (user)", ({ user }, { other }) =>
  each(MutualMatching._getMatches({ user }).is({ other })).form({ user: other }),
);

const InterestedInYou = endpoint(
  "/matching/interested-in-you",
  ({ session, user, time }) =>
    receive({ session })
      .then(where(now(time)).then(Sessioning.current({ session, now: time }).responds({ subject: user })))
      .then(
        respond({ interested: InterestedInYouRows({ user }) }),
      ),
  { input: { defaults: { session: "" } } },
);

const Matches = endpoint(
  "/matching/matches",
  ({ session, user, time }) =>
    receive({ session })
      .then(where(now(time)).then(Sessioning.current({ session, now: time }).responds({ subject: user })))
      .then(
        respond({ matches: MatchRows({ user }) }),
      ),
  { input: { defaults: { session: "" } } },
);

export const composition = {
  Requests: { ShowInterest, ShowInterestUnavailable, Pass, Unmatch },
  Reads: { InterestedInYou, Matches },
};
