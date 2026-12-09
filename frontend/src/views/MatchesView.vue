<script setup lang="ts">
import { ref, watch } from "vue";
import { Heart, MessageCircle, X } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { openChatWith } from "../state/chats.ts";
import { loadProfile, nameOf, profileOf, ROLE_LABEL } from "../state/profiles.ts";
import { usePolling } from "../state/polling.ts";
import { useToast } from "../state/toast.ts";
import Avatar from "../components/Avatar.vue";
import EmptyTiles from "../components/EmptyTiles.vue";
import MatchMoment from "../components/MatchMoment.vue";
import ProfileSheet from "../components/ProfileSheet.vue";
import { sentence } from "../state/format.ts";

interface Person {
  user: string;
  /** The note sent with their interest (Interested in You only); empty when none. */
  note?: string;
}

const { go } = useNav();
const { show } = useToast();
const { state } = useSession();

const incoming = ref<Person[]>([]);
const matches = ref<Person[]>([]);
const loaded = ref(false);
const error = ref<string | null>(null);
const confirming = ref<string | null>(null);
const working = ref<string | null>(null);
/** Which of that person's buttons is waiting on the server, for its busy state. */
const acting = ref<"pass" | "interested" | "unmatch" | null>(null);
const matchWith = ref<string | null>(null);
const viewing = ref<string | null>(null);
const sheet = ref<InstanceType<typeof ProfileSheet> | null>(null);

async function refresh() {
  const [interested, matched] = await Promise.all([
    call<{ interested: Person[] }>("/matching/interested-in-you", (session) => api.matching["interested-in-you"]({ session })),
    call<{ matches: Person[] }>("/matching/matches", (session) => api.matching.matches({ session })),
  ]);
  if (interested.ok && matched.ok) {
    incoming.value = interested.data.interested;
    matches.value = matched.data.matches;
    error.value = null;
    loaded.value = true;
  } else error.value = (!interested.ok ? interested : (matched as { message: string })).message;
}
usePolling(refresh, 8000);

// Names and pitches come from each person's public profile.
watch(
  () => [...incoming.value, ...matches.value].map((each) => each.user),
  (users) => users.forEach((user) => void loadProfile(user)),
);

/** One line under each name: a founder's pitch, otherwise their role and school. */
function summary(user: string): string {
  const profile = profileOf(user);
  if (!profile || profile === "missing") return "";
  if (profile.startupPitch) return profile.startupPitch;
  return `${ROLE_LABEL[profile.role]}, ${profile.university}`;
}

async function respond(user: string, accept: boolean) {
  working.value = user;
  acting.value = accept ? "interested" : "pass";
  const result = accept
    ? await call<{ matched: boolean }>("/matching/show-interest", (session) => api.matching["show-interest"]({ session, other: user }))
    : await call("/matching/pass", (session) => api.matching.pass({ session, other: user }));
  working.value = null;
  acting.value = null;
  if (!result.ok) show(result.message, "error");
  else if (accept && (result.data as { matched?: boolean }).matched) matchWith.value = user;
  else if (accept) show(sentence(`Interest sent to ${nameOf(user)}`));
  else show(sentence(`You passed on ${nameOf(user)}`));
  await refresh();
}

/** Answer from inside the profile sheet: close it first so the match moment has the stage. */
function respondFromSheet(user: string, accept: boolean) {
  sheet.value?.close();
  setTimeout(() => void respond(user, accept), 280);
}

async function messageMatch() {
  const user = matchWith.value;
  matchWith.value = null;
  if (user) await openChatWith(user);
}

async function unmatch(user: string) {
  working.value = user;
  acting.value = "unmatch";
  const result = await call("/matching/unmatch", (session) => api.matching.unmatch({ session, other: user }));
  working.value = null;
  acting.value = null;
  confirming.value = null;
  if (result.ok) show(`${sentence(`You unmatched with ${nameOf(user)}`)} The conversation is closed.`);
  else show(result.message, "error");
  await refresh();
}
</script>

<template>
  <main class="page">
    <header class="page-head">
      <h1>Matches</h1>
      <p>Answer people who are interested in you, and talk to your matches. Select anyone to read their full profile.</p>
    </header>

    <!-- A failed refresh keeps the lists already shown; the next poll retries. -->
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div v-if="!loaded" v-show="!error" class="stack" role="status"><span class="visually-hidden">Loading matches…</span>
      <div class="skeleton" style="height: 74px; border-radius: 20px"></div>
      <div class="skeleton" style="height: 74px; border-radius: 20px"></div>
    </div>

    <template v-else>
      <section class="block" aria-labelledby="incoming-title">
        <h2 id="incoming-title" class="section-title first">
          Interested in you <span class="count" :class="{ soft: incoming.length === 0 }">{{ incoming.length }}</span>
        </h2>
        <p v-if="incoming.length === 0" class="quiet">No one yet. When someone shows interest in you, they'll appear here.</p>
        <TransitionGroup v-else tag="ul" name="row" class="rows">
          <li v-for="(person, index) in incoming" :key="person.user" class="rise" :style="{ '--i': index }">
            <button type="button" class="who" @click="viewing = person.user">
              <Avatar :username="person.user" :size="44" />
              <span class="text">
                <b>{{ nameOf(person.user) }}</b>
                <small>{{ summary(person.user) || "Wants to build with you" }}</small>
              </span>
            </button>
            <span class="actions">
              <button class="btn quiet small" type="button" :disabled="working === person.user" :aria-busy="working === person.user && acting === 'pass'" :aria-label="`Pass on ${nameOf(person.user)}`" @click="respond(person.user, false)">
                <X :size="15" aria-hidden="true" /> {{ working === person.user && acting === "pass" ? "Passing…" : "Pass" }}
              </button>
              <button class="btn small interest" type="button" :disabled="working === person.user" :aria-busy="working === person.user && acting === 'interested'" @click="respond(person.user, true)">
                <Heart :size="15" aria-hidden="true" /> {{ working === person.user && acting === "interested" ? "Sending…" : "Show interest back" }}
              </button>
            </span>
            <p v-if="person.note" class="their-note">
              <span class="visually-hidden">Their note: </span>{{ person.note }}
            </p>
          </li>
        </TransitionGroup>
      </section>

      <section class="block" aria-labelledby="matches-title">
        <h2 id="matches-title" class="section-title">
          Your matches <span class="count soft">{{ matches.length }}</span>
        </h2>
        <div v-if="matches.length === 0" class="empty">
          <EmptyTiles :names="['jo', 'lu', 'pia']" />
          <strong>No matches yet</strong>
          <p>A match happens when you both show interest. Discover is the place to start.</p>
          <button class="btn quiet" type="button" @click="go('discover')">Go to Discover</button>
        </div>
        <TransitionGroup v-else tag="ul" name="row" class="rows">
          <li v-for="(person, index) in matches" :key="person.user" class="rise" :class="{ confirming: confirming === person.user }" :style="{ '--i': index + incoming.length }">
            <button type="button" class="who" @click="viewing = person.user">
              <Avatar :username="person.user" :size="44" />
              <span class="text">
                <b>{{ nameOf(person.user) }}</b>
                <small>{{ confirming === person.user ? "Unmatching closes your conversation." : summary(person.user) || "Matched" }}</small>
              </span>
            </button>
            <span class="actions">
              <template v-if="confirming === person.user">
                <button class="btn quiet small" type="button" @click="confirming = null">Keep</button>
                <button class="btn danger small" type="button" :disabled="working === person.user" :aria-busy="working === person.user && acting === 'unmatch'" @click="unmatch(person.user)">{{ working === person.user && acting === "unmatch" ? "Unmatching…" : "Unmatch" }}</button>
              </template>
              <template v-else>
                <button class="btn ghost small" type="button" @click="confirming = person.user">Unmatch</button>
                <button class="btn small" type="button" @click="openChatWith(person.user)">
                  <MessageCircle :size="15" aria-hidden="true" /> Message
                </button>
              </template>
            </span>
          </li>
        </TransitionGroup>
      </section>
    </template>

    <ProfileSheet
      v-if="viewing"
      ref="sheet"
      :user="viewing"
      :interested="incoming.some((each) => each.user === viewing)"
      @close="viewing = null"
    >
      <template v-if="incoming.some((each) => each.user === viewing)">
        <button class="btn quiet large" type="button" @click="respondFromSheet(viewing!, false)"><X :size="17" aria-hidden="true" /> Pass</button>
        <button class="btn large interest" type="button" @click="respondFromSheet(viewing!, true)"><Heart :size="17" aria-hidden="true" /> Show interest back</button>
      </template>
      <template v-else-if="matches.some((each) => each.user === viewing)">
        <span></span>
        <button class="btn large" type="button" @click="openChatWith(viewing!)"><MessageCircle :size="17" aria-hidden="true" /> Message</button>
      </template>
    </ProfileSheet>

    <MatchMoment
      v-if="matchWith"
      :me="state.username ?? '?'"
      :other="matchWith"
      :other-name="nameOf(matchWith)"
      @close="matchWith = null"
      @message="messageMatch"
    />
  </main>
</template>

<style scoped>
.page {
  max-width: 880px;
}
.section-title.first {
  margin-top: 0;
}
.quiet {
  margin: 0;
  padding: var(--space-6);
  border-radius: var(--radius-card);
  background: var(--card-glass);
  color: var(--muted);
}
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--card-glass);
}
.rows li {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-4);
  padding: 14px 18px;
  transition: background var(--dur-fast) ease;
}
.rows li + li {
  border-top: 1px solid var(--line);
}
.rows li.confirming {
  background: var(--danger-tint);
}
.who {
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
  color: var(--ink);
  cursor: pointer;
}
.text {
  min-width: 0;
}
.text b {
  display: block;
  font-weight: 500;
}
.who:hover b {
  text-decoration: underline;
  text-underline-offset: 3px;
}
/* The note that came with their interest, under the row, in their own words. */
.their-note {
  flex-basis: 100%;
  margin: 0 0 0 58px;
  padding: 2px 0 2px 12px;
  border-left: 2px solid var(--line-strong);
  color: var(--text);
  font-size: var(--text-sm);
  line-height: 1.5;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .their-note {
    margin-left: 0;
  }
}
.text small {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-sm);
}
.actions {
  display: flex;
  gap: var(--space-2);
}
.row-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s ease;
}
.row-leave-to {
  opacity: 0;
  transform: translateX(-24px);
}
@media (max-width: 560px) {
  .actions {
    width: 100%;
    padding-left: 58px;
  }
}
</style>
