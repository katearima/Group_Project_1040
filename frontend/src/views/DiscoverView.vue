<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { Ban, Bookmark, Heart, MessageSquarePlus, RotateCcw, SkipForward, X } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { percent, sentence } from "../state/format.ts";
import { openChatWith } from "../state/chats.ts";
import { loadProfile, nameOf, profileOf, ROLE_LABEL } from "../state/profiles.ts";
import { type MissingItem, type PublishFields, hasEverPublished, listInWords, markPublished, missingForPublish, publishToastMessage } from "../state/publishing.ts";
import { usePolling } from "../state/polling.ts";
import { useToast } from "../state/toast.ts";
import Avatar from "../components/Avatar.vue";
import EmptyTiles from "../components/EmptyTiles.vue";
import MatchMoment from "../components/MatchMoment.vue";
import PersonProfile from "../components/PersonProfile.vue";
import ProfileSheet from "../components/ProfileSheet.vue";
import Sticker from "../components/Sticker.vue";

interface Candidate {
  user: string;
  score: number;
}

const { go } = useNav();
const { show } = useToast();
const { state } = useSession();

const tab = ref<"queue" | "saved">("queue");
const feed = ref<Candidate[]>([]);
const saved = ref<Candidate[]>([]);
const matched = ref<Set<string>>(new Set());
const interestedInMe = ref<Set<string>>(new Set());
const loaded = ref(false);
const error = ref<string | null>(null);
const hasPublished = ref<boolean | null>(null);
/** Whether you have a profile at all, and what it still needs before it can be published. */
const hasProfile = ref<boolean | null>(null);
const missing = ref<MissingItem[]>([]);
const publishing = ref(false);
const working = ref(false);
/** Which button is waiting on the server, so only that one shows the busy state (aria-busy). */
const acting = ref<{ action: "pass" | "save" | "return" | "interested"; user: string } | null>(null);
function busyOn(action: "pass" | "save" | "return" | "interested", user: string | undefined): boolean {
  return acting.value?.action === action && acting.value.user === user;
}
const matchWith = ref<string | null>(null);
const viewing = ref<string | null>(null);
const sheet = ref<InstanceType<typeof ProfileSheet> | null>(null);
/** Which way the top card leaves, so the motion shows what happened to it. */
const leaving = ref<"skip" | "send">("skip");

const skipped = ref<string[]>([]);

/** People still to look at: unseen ones in feed order, then skipped ones in the order they were skipped. */
const queue = computed(() => {
  const eligible = feed.value.filter((each) => !matched.value.has(each.user));
  const fresh = eligible.filter((each) => !skipped.value.includes(each.user));
  const later = skipped.value
    .map((user) => eligible.find((each) => each.user === user))
    .filter((each): each is Candidate => each !== undefined);
  return [...fresh, ...later];
});
/** Saved profiles still waiting for a decision, in server score order. */
const savedList = computed(() => saved.value.filter((each) => !matched.value.has(each.user)));
/** The person on show; the rest of the queue waits in the rail. */
const top = computed(() => queue.value[0] ?? null);
const upNext = computed(() => queue.value.slice(1, 5));
/** The Queue tab's tooltip and screen reader text: how many are queued and who comes next. */
const queueSummary = computed(() => {
  const count = `${queue.value.length} ${queue.value.length === 1 ? "person" : "people"} in your queue`;
  return upNext.value.length ? `${count}. Up next: ${upNext.value.map((each) => nameOf(each.user)).join(", ")}` : count;
});

// Load the profiles that are on screen, the next few in the deck, and any saved profiles.
watch(
  () => [
    ...queue.value.slice(0, 5).map((each) => each.user),
    ...savedList.value.map((each) => each.user),
  ],
  (users) => new Set(users).forEach((user) => void loadProfile(user)),
  { immediate: true },
);

async function refresh() {
  const [result, savedResult, matches, incoming] = await Promise.all([
    call<{ feed: Candidate[] }>("/recommendations/feed", (session) => api.recommendations.feed({ session })),
    call<{ saved: Candidate[] }>("/recommendations/saved", (session) => api.recommendations.saved({ session })),
    call<{ matches: { user: string }[] }>("/matching/matches", (session) => api.matching.matches({ session })),
    call<{ interested: { user: string }[] }>("/matching/interested-in-you", (session) =>
      api.matching["interested-in-you"]({ session }),
    ),
    loadMine(),
  ]);
  if (matches.ok) matched.value = new Set(matches.data.matches.map((each) => each.user));
  if (incoming.ok) interestedInMe.value = new Set(incoming.data.interested.map((each) => each.user));
  if (savedResult.ok) saved.value = savedResult.data.saved;
  if (result.ok) {
    feed.value = result.data.feed;
    error.value = null;
  } else if (!loaded.value) {
    error.value = result.message;
  }
  loaded.value = true;
}

async function loadMine() {
  const mine = await call<PublishFields & { visible: boolean }>("/profiles/mine", (session) => api.profiles.mine({ session }));
  // A failed read (rate limit, network) keeps what we knew; only "no profile" means there is none.
  if (!mine.ok && mine.error !== "NOT_FOUND") return;
  hasProfile.value = mine.ok;
  hasPublished.value = mine.ok ? mine.data.visible : false;
  if (hasPublished.value) markPublished(state.username);
  missing.value = mine.ok ? missingForPublish(mine.data) : [];
}
usePolling(refresh, 10000);

/**
 * Publishes in one click. The button is only offered for a complete profile; if the server still
 * refuses (the profile changed in another tab), this names exactly what is missing and opens the
 * Profile page, where each missing item links to its field.
 */
async function publish() {
  const firstPublish = !hasEverPublished(state.username);
  publishing.value = true;
  const result = await call("/profiles/publish", (session) => api.profiles.publish({ session }));
  publishing.value = false;
  if (result.ok) {
    hasPublished.value = true;
    markPublished(state.username);
    show(publishToastMessage(firstPublish));
    await refresh();
    return;
  }
  if (result.error === "UNAUTHORIZED") return;
  await loadMine();
  show(missing.value.length ? `Before you can publish, add ${listInWords(missing.value)}.` : result.message, "error");
  go("profile", missing.value[0]?.page);
}

const deckEl = ref<HTMLElement | null>(null);
/** Focus the new top card; the departing card is still in the DOM while it animates out. */
async function focusTop() {
  await nextTick();
  const user = top.value?.user;
  deckEl.value?.querySelector<HTMLElement>(`.person-card[data-user="${CSS.escape(user ?? "")}"]`)?.focus({ preventScroll: true });
}

/**
 * The profile scrolls with the page, so when the next person comes up after you scrolled
 * down through the last one, bring the page back to where their header starts.
 *
 * Until that scroll settles, the new profile's slim bar stays hidden (`settling`): it is measured
 * while the page is still scrolled down, so it would fade in partway, sit low under the card's
 * deal-in, then fade out again over the name at the top (the user study's scrolling glitch).
 */
const stageEl = ref<HTMLElement | null>(null);
const settling = ref(false);
let stopSettling: (() => void) | undefined;
const hasScrollEnd = "onscrollend" in document;
function holdBarUntilScrollSettles() {
  stopSettling?.();
  settling.value = true;
  let quiet: number | undefined;
  const done = () => {
    settling.value = false;
    window.removeEventListener("scroll", onMove);
    window.removeEventListener("scrollend", done);
    window.clearTimeout(quiet);
    window.clearTimeout(limit);
    stopSettling = undefined;
  };
  // Settled when the browser says scrolling ended (`scrollend`), or, where it can't, once no scroll
  // event has come for a moment after the first one. A late-starting smooth scroll (busy phone)
  // so never ends the hold early; the limit still caps it, and covers a scroll that never starts.
  const onMove = () => {
    window.clearTimeout(quiet);
    if (!hasScrollEnd) quiet = window.setTimeout(done, 150);
  };
  const limit = window.setTimeout(done, 1500);
  window.addEventListener("scroll", onMove, { passive: true });
  window.addEventListener("scrollend", done);
  stopSettling = done;
}
onUnmounted(() => stopSettling?.());
watch(
  () => top.value?.user,
  (user, previous) => {
    const stage = stageEl.value;
    if (!user || !previous || !stage) return;
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-height")) || 0;
    const target = stage.getBoundingClientRect().top + window.scrollY - bar - 12;
    if (window.scrollY <= target) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    holdBarUntilScrollSettles();
    window.scrollTo({ top: Math.max(0, target), behavior: smooth ? "smooth" : "auto" });
  },
);

function skip(refocus = false) {
  const person = top.value;
  if (!person || working.value) return;
  leaving.value = "skip";
  skipped.value = [...skipped.value.filter((user) => user !== person.user), person.user];
  if (refocus) void focusTop();
}

/** ← skips only while the card itself has focus, not one of its buttons. */
function onCardKey(event: KeyboardEvent) {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  skip(true);
}

async function saveForLater() {
  const person = top.value;
  if (!person || working.value) return;
  working.value = true;
  acting.value = { action: "save", user: person.user };
  const result = await call("/recommendations/see-later", (session) =>
    api.recommendations["see-later"]({ session, candidate: person.user }),
  );
  working.value = false;
  acting.value = null;
  if (!result.ok) {
    if (result.error === "NOT_FOUND") dropFromLists(person.user);
    show(result.message, "error");
    return;
  }
  leaving.value = "send";
  feed.value = feed.value.filter((each) => each.user !== person.user);
  skipped.value = skipped.value.filter((user) => user !== person.user);
  if (!saved.value.some((each) => each.user === person.user)) {
    saved.value = [...saved.value, person].sort((a, b) => b.score - a.score);
  }
  show(`Saved ${nameOf(person.user)} for later.`);
}

async function returnToFeed(user: string) {
  if (working.value) return;
  const person = saved.value.find((each) => each.user === user);
  working.value = true;
  acting.value = { action: "return", user };
  const result = await call("/recommendations/return-to-feed", (session) =>
    api.recommendations["return-to-feed"]({ session, candidate: user }),
  );
  working.value = false;
  acting.value = null;
  if (!result.ok) {
    if (result.error === "NOT_FOUND") dropFromLists(user);
    show(result.message, "error");
    return;
  }
  saved.value = saved.value.filter((each) => each.user !== user);
  if (person && !feed.value.some((each) => each.user === user)) {
    feed.value = [...feed.value, person].sort((a, b) => b.score - a.score);
  }
  show(`${nameOf(user)} returned to your Discover queue.`);
}

function savedSummary(user: string): string {
  const profile = profileOf(user);
  if (!profile || profile === "missing") return "";
  if (profile.startupPitch) return profile.startupPitch;
  return `${ROLE_LABEL[profile.role]}, ${profile.university}`;
}

function dropFromLists(user: string) {
  forgetNote(user);
  feed.value = feed.value.filter((each) => each.user !== user);
  saved.value = saved.value.filter((each) => each.user !== user);
  skipped.value = skipped.value.filter((each) => each !== user);
  if (interestedInMe.value.has(user)) {
    const rest = new Set(interestedInMe.value);
    rest.delete(user);
    interestedInMe.value = rest;
  }
}

async function passOn(targetUser?: string) {
  const user = targetUser ?? top.value?.user;
  if (!user || working.value) return;
  working.value = true;
  acting.value = { action: "pass", user };
  const result = await call("/matching/pass", (session) => api.matching.pass({ session, other: user }));
  working.value = false;
  acting.value = null;
  const name = nameOf(user);
  if (!result.ok) {
    if (result.error === "CONFLICT") {
      leaving.value = "skip";
      dropFromLists(user);
      show(`You've already decided about ${name}, so they're out of your queue.`);
    } else {
      show(result.message, "error");
    }
    return;
  }
  leaving.value = "skip";
  dropFromLists(user);
  show(`${sentence(`Passed on ${name}`)} They won't appear in Discover again.`);
}

/*
 * A short note can go with Show interest from the bar ("cold pitch"): the other person sees it with
 * the interest notification and in their Interested in You list. Messaging itself stays match-only.
 * It's offered only when interest won't match at once; someone already interested in you can be
 * messaged as soon as you match.
 */
const NOTE_MAX = 200;
const noting = ref(false);
const note = ref("");
const noteEl = ref<HTMLTextAreaElement | null>(null);
const canNote = computed(() => !!top.value && !interestedInMe.value.has(top.value.user));
const noteLeft = computed(() => NOTE_MAX - note.value.trim().length);
async function openNote() {
  noting.value = true;
  await nextTick();
  noteEl.value?.focus();
}
const noteTab = ref<HTMLButtonElement | null>(null);
/**
 * Unsent notes, by person. The top person can change without a decision (a refresh reorders the
 * queue, or a skip), so a note being written is kept and comes back with its person.
 */
const drafts = new Map<string, string>();
function closeNote() {
  noting.value = false;
  note.value = "";
}
/** The person was decided on or left the queue: their unsent note goes too. */
function forgetNote(user: string) {
  drafts.delete(user);
  if (top.value?.user === user) closeNote();
}
/** ✕ or Esc: remove the note and put focus back on "Add a note", which the box replaced. */
async function dismissNote() {
  if (top.value) drafts.delete(top.value.user);
  closeNote();
  await nextTick();
  noteTab.value?.focus();
}
// A note belongs to one person: keep it with them and show the new person's own, if any.
watch(
  () => top.value?.user,
  (user, previous) => {
    if (previous && noting.value && note.value.trim()) drafts.set(previous, note.value);
    closeNote();
    const kept = user ? drafts.get(user) : undefined;
    if (kept !== undefined) {
      note.value = kept;
      noting.value = true;
    }
  },
);

async function interested(targetUser?: string) {
  const user = targetUser ?? top.value?.user;
  if (!user || working.value) return;
  // Only the bar's own person carries the note being written.
  // A note whose box is gone (they became interested in you meanwhile) is never sent unseen.
  const withNote = !targetUser && noting.value && canNote.value ? note.value.trim() : "";
  if (withNote.length > NOTE_MAX) return;
  working.value = true;
  acting.value = { action: "interested", user };
  const result = await call<{ matched: boolean }>("/matching/show-interest", (session) =>
    api.matching["show-interest"]({ session, other: user, note: withNote }),
  );
  working.value = false;
  acting.value = null;
  const name = nameOf(user);
  if (!result.ok) {
    if (result.error === "CONFLICT") {
      // Already decided (perhaps in another tab): take them out of the queue and move on.
      leaving.value = "skip";
      dropFromLists(user);
      show(`You've already decided about ${name}, so they're out of your queue.`);
    } else if (result.error === "INVALID_REQUEST") {
      // The note was too long; keep it so it can be shortened.
      show(result.message, "error");
    } else if (result.error === "NOT_FOUND") {
      // They unpublished their profile since the queue loaded.
      leaving.value = "skip";
      dropFromLists(user);
      show(`${name} is no longer available, so they're out of your queue.`);
    } else {
      show(result.message, "error");
    }
    return;
  }
  leaving.value = "send";
  dropFromLists(user);
  if (result.data.matched) {
    matched.value = new Set([...matched.value, user]);
    matchWith.value = user;
  } else {
    show(withNote ? sentence(`Interest and your note sent to ${name}`) : `${sentence(`Interest sent to ${name}`)} You'll hear if they say yes.`);
  }
}

function actFromSheet(action: "pass" | "interested", user: string) {
  sheet.value?.close();
  setTimeout(() => {
    if (action === "pass") void passOn(user);
    else void interested(user);
  }, 280);
}

async function messageMatch() {
  const user = matchWith.value;
  matchWith.value = null;
  if (user) await openChatWith(user);
}

// Dragging the card left skips; vertical movement is left to the page's scrolling.
const drag = ref({ x: 0, active: false });
let startX = 0;
let startY = 0;
let mode: "pending" | "drag" | null = null;
function onPointerDown(event: PointerEvent) {
  // Buttons and the sideways photo strip handle their own drags; only the rest of the card skips.
  if ((event.target as HTMLElement).closest("button, .gallery")) return;
  startX = event.clientX;
  startY = event.clientY;
  mode = "pending";
}
function onPointerMove(event: PointerEvent) {
  if (!mode) return;
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;
  if (mode === "pending") {
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      mode = "drag";
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      drag.value.active = true;
    } else if (Math.abs(dy) > 8) {
      mode = null;
      return;
    } else return;
  }
  // A rubber band to the right: showing interest can't be undone, so it stays a button.
  drag.value.x = dx > 0 ? Math.pow(dx, 0.6) : dx;
}
function onPointerUp() {
  if (mode === "drag") {
    // Skip first: the leaving card keeps its dragged position and flies on from there,
    // while the reset below only reaches the card that becomes the new top.
    if (drag.value.x < -120) skip();
    drag.value = { x: 0, active: false };
  }
  mode = null;
}
const hintOpacity = computed(() => Math.min(1, Math.max(0, -drag.value.x / 120)));
</script>


<template>
  <main class="page discover">
    <header class="page-head">
      <div class="page-head-row">
        <div>
          <h1>Discover</h1>
          <p>One person at a time, best fit first. Scroll to read their pitch or what they've built. Swipe left (<SkipForward :size="14" class="inline-icon" aria-label="Skip" />) to skip.</p>
        </div>
        <div v-if="loaded && !error && hasPublished" class="subtabs" role="tablist" aria-label="Discover views">
          <button
            type="button"
            role="tab"
            class="subtab"
            :aria-selected="tab === 'queue'"
            :title="queueSummary"
            @click="tab = 'queue'"
          >
            Queue <span class="count soft">{{ queue.length }}</span>
            <span v-if="upNext.length" class="faces tab-faces" aria-hidden="true">
              <Avatar v-for="person in upNext" :key="person.user" :username="person.user" :size="22" />
            </span>
            <span class="visually-hidden">{{ queueSummary }}</span>
          </button>
          <button
            type="button"
            role="tab"
            class="subtab"
            :aria-selected="tab === 'saved'"
            @click="tab = 'saved'"
          >
            <Bookmark :size="15" aria-hidden="true" /> Saved for later <span class="count" :class="{ soft: savedList.length === 0 }">{{ savedList.length }}</span>
          </button>
        </div>
      </div>
    </header>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>

    <div v-else-if="!loaded" class="stage" role="status"><span class="visually-hidden">Loading people…</span>
      <div class="row" style="gap: 18px; padding: 24px">
        <div class="skeleton" style="width: 92px; height: 92px; border-radius: 50%"></div>
        <div style="flex: 1">
          <div class="skeleton" style="width: 20%; height: 22px; border-radius: 999px"></div>
          <div class="skeleton" style="width: 45%; height: 30px; margin-top: 10px"></div>
        </div>
      </div>
      <div class="skeleton" style="height: 150px; margin: 0 24px 24px; border-radius: 18px"></div>
    </div>

    <div v-else-if="tab === 'saved'" class="saved-wrap">
      <div v-if="savedList.length === 0" class="empty">
        <EmptyTiles :names="['jo', 'lu', 'pia']" />
        <strong>No saved profiles yet</strong>
        <p>Save someone from Discover when you want more time before deciding.</p>
        <button class="btn" type="button" @click="tab = 'queue'">Back to Discover</button>
      </div>
      <TransitionGroup v-else tag="ul" name="row" class="rows">
        <li v-for="(person, index) in savedList" :key="person.user" class="rise" :style="{ '--i': index }">
          <button type="button" class="who" @click="viewing = person.user">
            <Avatar :username="person.user" :size="44" />
            <span class="text">
              <b>
                {{ nameOf(person.user) }}
                <span class="mono saved-pct">{{ percent(person.score) }}% fit</span>
              </b>
              <small>{{ savedSummary(person.user) || "Saved from Discover" }}</small>
            </span>
          </button>
          <span class="row-actions">
            <button
              class="btn quiet small"
              type="button"
              :disabled="working"
              :aria-busy="busyOn('pass', person.user)"
              @click="passOn(person.user)"
            >
              <Ban :size="14" aria-hidden="true" /> {{ busyOn("pass", person.user) ? "Passing…" : "Pass" }}
            </button>
            <button
              class="btn quiet small"
              type="button"
              :disabled="working"
              :aria-busy="busyOn('return', person.user)"
              @click="returnToFeed(person.user)"
            >
              <RotateCcw :size="14" aria-hidden="true" /> {{ busyOn("return", person.user) ? "Returning…" : "Return to queue" }}
            </button>
            <button
              class="btn small interest"
              type="button"
              :disabled="working"
              :aria-busy="busyOn('interested', person.user)"
              @click="interested(person.user)"
            >
              <Heart :size="14" aria-hidden="true" /> {{ busyOn("interested", person.user) ? "Sending…" : "Show interest" }}
            </button>
          </span>
        </li>
      </TransitionGroup>
    </div>

    <div v-else-if="!top" class="empty">
      <Sticker kind="star" tone="sun" :size="48" :rotate="-12" :delay="0.2" style="left: 7%; top: 7%" />
      <Sticker kind="heart" tone="flame" :size="44" :rotate="12" :delay="0.35" style="right: 7%; top: 10%" />
      <EmptyTiles />
      <template v-if="hasProfile === false">
        <strong>Create your profile to get recommendations</strong>
        <p>Tell us what you do and what you care about. Your queue fills in once your profile is live.</p>
        <button class="btn" type="button" @click="go('profile')">Create your profile</button>
      </template>
      <template v-else-if="hasPublished === false && missing.length">
        <strong>Finish your profile to get recommendations</strong>
        <p>Before you can publish, add {{ listInWords(missing) }}.</p>
        <button class="btn" type="button" @click="go('profile', missing[0]?.page)">Finish your profile</button>
      </template>
      <template v-else-if="hasPublished === false">
        <strong>Publish your profile to get recommendations</strong>
        <p>Your profile is currently hidden. Publish it to appear in Discover and see matches.</p>
        <button class="btn" type="button" :disabled="publishing" :aria-busy="publishing" @click="publish">{{ publishing ? "Publishing…" : "Publish profile" }}</button>
      </template>
      <template v-else>
        <strong>You're all caught up</strong>
        <p>New people appear here as they publish. Widening your preferences can help.</p>
        <div class="row wrap" style="justify-content: center">
          <button v-if="savedList.length > 0" class="btn" type="button" @click="tab = 'saved'">
            Review saved ({{ savedList.length }})
          </button>
          <button class="btn quiet" type="button" @click="go('profile', 'preferences')">Adjust preferences</button>
        </div>
      </template>
    </div>

    <div v-else class="main">
      <div v-if="interestedInMe.size > 0" class="strip">
        <button type="button" class="waiting" @click="go('matches')">
          <Heart :size="15" aria-hidden="true" />
          {{ interestedInMe.size }} {{ interestedInMe.size === 1 ? "person is" : "people are" }} waiting on you
          <span class="waiting-cta">Review</span>
        </button>
      </div>

      <section ref="stageEl" class="stage" aria-label="Recommended person">
        <div ref="deckEl" class="deck" :class="{ settling }" :data-leave="leaving">
          <Transition name="deal">
            <article
              :key="top.user"
              class="person-card"
              :data-user="top.user"
              :class="{ dragging: drag.active }"
              :style="drag.x ? { transform: `translateX(${drag.x}px) rotate(${drag.x / 60}deg)` } : undefined"
              tabindex="0"
              :aria-label="`${nameOf(top.user)}, ${percent(top.score)} percent fit. Press the left arrow to skip.`"
              @keydown.left="onCardKey"
              @pointerdown="onPointerDown"
              @pointermove="onPointerMove"
              @pointerup="onPointerUp"
              @pointercancel="onPointerUp"
            >
              <span class="drag-hint" :style="{ opacity: hintOpacity }" aria-hidden="true">Skip</span>
              <PersonProfile
                :user="top.user"
                :profile="profileOf(top.user)"
                :score="top.score"
                :interested="interestedInMe.has(top.user)"
                flow
              />
            </article>
          </Transition>
        </div>
        <footer class="actions">
          <button
            v-if="canNote && !noting"
            ref="noteTab"
            class="note-tab"
            type="button"
            :disabled="working"
            @click="openNote"
          >
            <MessageSquarePlus :size="15" aria-hidden="true" /> Add a note
          </button>
          <div v-if="noting && canNote" class="note-box" @keydown.esc.stop="dismissNote">
            <div class="note-head">
              <label for="interest-note">A note with your interest <span class="optional">(optional)</span></label>
              <button type="button" class="note-close" aria-label="Remove the note" @click="dismissNote">
                <X :size="16" aria-hidden="true" />
              </button>
            </div>
            <textarea
              id="interest-note"
              ref="noteEl"
              v-model="note"
              rows="2"
              :maxlength="NOTE_MAX + 20"
              :placeholder="`Say why you'd like to build with ${top ? nameOf(top.user).split(/\s+/)[0] : 'them'}…`"
              :aria-invalid="noteLeft < 0 ? 'true' : undefined"
              aria-describedby="interest-note-hint"
            ></textarea>
            <div id="interest-note-hint" class="note-foot">
              <span>They'll see it with your interest. You can chat once you match.</span>
              <span class="mono" :class="{ over: noteLeft < 0 }" aria-live="polite">{{ noteLeft < 0 ? `${-noteLeft} too many` : `${noteLeft} left` }}</span>
            </div>
          </div>
          <button
            class="btn quiet large"
            type="button"
            :disabled="working"
            :aria-busy="busyOn('pass', top?.user)"
            title="Pass: never show this person again"
            aria-label="Pass: never show this person again"
            @click="passOn()"
          >
            <Ban :size="18" aria-hidden="true" /> <span class="compact-label">Pass</span>
          </button>
          <button
            class="btn quiet large"
            type="button"
            :disabled="working"
            title="Skip: move to the back of the queue for this visit"
            aria-label="Skip: move to the back of the queue for this visit"
            @click="skip()"
          >
            <SkipForward :size="18" aria-hidden="true" /> <span class="compact-label">Skip</span>
          </button>
          <button
            class="btn quiet large"
            type="button"
            :disabled="working"
            :aria-busy="busyOn('save', top?.user)"
            title="Save: keep in Saved for later"
            aria-label="Save: keep in Saved for later"
            @click="saveForLater()"
          >
            <Bookmark :size="18" aria-hidden="true" /> <span class="compact-label">Save</span>
          </button>
          <button
            class="btn large interest"
            type="button"
            :disabled="working || (noting && noteLeft < 0)"
            :aria-busy="busyOn('interested', top?.user)"
            @click="interested()"
          >
            <Heart :size="18" aria-hidden="true" />
            {{ busyOn("interested", top?.user) ? "Sending…" : "Show interest" }}
          </button>
        </footer>
      </section>
    </div>

    <ProfileSheet
      v-if="viewing"
      ref="sheet"
      :user="viewing"
      :interested="interestedInMe.has(viewing)"
      @close="viewing = null"
    >
      <button class="btn quiet large" type="button" :disabled="working" @click="actFromSheet('pass', viewing!)">
        <Ban :size="17" aria-hidden="true" /> Pass
      </button>
      <button class="btn large interest" type="button" :disabled="working" @click="actFromSheet('interested', viewing!)">
        <Heart :size="17" aria-hidden="true" /> Show interest
      </button>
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
.discover {
  max-width: 1120px;
}
/* The profile card sits close under the heading. */
.page-head {
  margin-bottom: var(--space-4);
}
.page-head-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}
.subtabs {
  display: inline-flex;
  gap: 2px;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: var(--band);
}
.subtab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  color: var(--muted);
  font-weight: 500;
  font-size: var(--text-sm);
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}
.subtab[aria-selected="true"] {
  background: var(--canvas);
  color: var(--ink);
  box-shadow: var(--shadow-card);
}
.saved-wrap {
  max-width: 880px;
}
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  overflow: hidden;
  background: var(--canvas);
}
.rows li {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-4);
  padding: 14px 18px;
}
.rows li + li {
  border-top: 1px solid var(--line);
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
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}
.who:hover b {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.saved-pct {
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.text small {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-sm);
}
.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
/* Above the profile: the queue, who's next and who's waiting on you, in one quiet line. */
.strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-5);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--line);
  color: var(--muted);
}
.faces {
  display: inline-flex;
}
.faces > * + * {
  margin-left: -8px;
}
.faces > * {
  border-radius: 50%;
  box-shadow: 0 0 0 2px var(--canvas);
}
/* Who's up next, inside the Queue tab beside its count. */
.tab-faces > * + * {
  margin-left: -6px;
}
/* The Skip button's icon, set in the description's line of text. */
.inline-icon {
  display: inline-block;
  vertical-align: -2px;
}
.waiting {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--band);
  color: var(--ink);
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.waiting:hover {
  background: var(--plate);
}
.waiting-cta {
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
}
/* The profile is the page: no frame around it, and the window does the scrolling. */
.stage {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  /* Line the profile's own padding up with the page title. */
  margin: 0 calc(-1 * var(--space-6));
}
.deck {
  position: relative;
}
.person-card {
  position: relative;
  /* Clear, so the page's backdrop shape shows through; a leaving card stays solid (below). */
  background: transparent;
  touch-action: pan-y;
  user-select: none;
  transform-origin: 50% 100%;
  transition:
    transform 0.5s var(--ease-spring),
    opacity 0.35s var(--ease-out);
}
.person-card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
  border-radius: var(--radius-card);
}
.person-card.dragging {
  transition: none;
}
.drag-hint {
  position: absolute;
  top: 22px;
  right: 22px;
  z-index: 6;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: var(--on-ink);
  font-size: 12px;
  font-weight: 600;
  pointer-events: none;
}
/*
 * Skip, Pass, Save, and Show interest stay at the bottom of the window while you read: a bar in
 * the top bar's near-white, with wide uppercase labels and one solid button for the main action.
 */
.actions {
  position: sticky;
  bottom: var(--space-4);
  z-index: 5;
  display: grid;
  /* minmax(0, …): the main button never pushes the bar wider than the window. */
  grid-template-columns: auto auto auto minmax(0, 1fr);
  gap: 6px;
  width: min(700px, calc(100% - 2 * var(--space-6)));
  margin: 0 auto;
  padding: 6px;
  /* The top bar's see-through near-white, blurred like it, so it stands apart from the tinted card behind it. */
  border: 1px solid var(--line-strong);
  border-radius: 6px;
  background: var(--bar-glass);
  backdrop-filter: saturate(1.3) blur(14px);
  -webkit-backdrop-filter: saturate(1.3) blur(14px);
  box-shadow: 0 10px 28px -10px rgba(0, 0, 0, 0.18);
}
/* "Add a note" sits on the bar's top edge like a tab, so the four buttons keep their room. */
.note-tab {
  position: absolute;
  right: 10px;
  bottom: 100%;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-bottom: 0;
  border-radius: 6px 6px 0 0;
  background: var(--bar-glass);
  backdrop-filter: saturate(1.3) blur(14px);
  -webkit-backdrop-filter: saturate(1.3) blur(14px);
  color: var(--ink);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}
/* A 44 px tap area around the small tab. */
/* The tab is drawn 30 px tall but answers taps across a full --hit height, reaching upward. */
.note-tab::after {
  content: "";
  position: absolute;
  inset: auto -4px 0;
  height: var(--hit);
}
.note-tab:hover:not(:disabled) {
  background: var(--bar-glass) linear-gradient(var(--state-hover), var(--state-hover));
}
.note-tab:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
/* Wider screens: more room above and below the buttons. */
@media (min-width: 721px) {
  .actions {
    padding: 12px 6px;
  }
}
/* The note opens above the buttons, inside the same pinned bar. */
.note-box {
  grid-column: 1 / -1;
  min-width: 0;
  display: grid;
  gap: 6px;
  padding: 6px 6px 8px;
}
.note-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.note-head label {
  font-weight: 500;
  font-size: var(--text-sm);
  color: var(--ink);
}
.optional {
  color: var(--muted);
  font-weight: 400;
}
.note-close {
  position: relative;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: -6px -4px -6px 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--muted);
  cursor: pointer;
}
/* Drawn at 32 px, tappable across the full --hit square (like .icon-btn). */
.note-close::after {
  content: "";
  position: absolute;
  inset: 50% auto auto 50%;
  width: var(--hit);
  height: var(--hit);
  transform: translate(-50%, -50%);
}
.note-close:hover {
  background: var(--state-hover);
  color: var(--ink);
}
.note-box textarea {
  min-height: 64px;
  background: var(--canvas);
}
.note-foot {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  color: var(--muted);
  font-size: var(--text-xs);
}
.note-foot .mono {
  flex: none;
  white-space: nowrap;
}
.note-foot .over {
  color: var(--danger);
  font-weight: 600;
}
@media (prefers-reduced-motion: no-preference) {
  .note-box {
    animation: note-in 0.22s var(--ease-out);
  }
}
@keyframes note-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}
.actions .btn {
  border-radius: 3px;
  font-family: var(--font-wide);
  font-weight: 500;
  font-stretch: 100%;
  font-size: 13px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.actions .btn.quiet {
  border-color: transparent;
  background: transparent;
  color: var(--ink);
}
.actions .btn.quiet:hover:not(:disabled) {
  border-color: transparent;
  background: var(--state-hover);
}
.actions .btn.quiet:active:not(:disabled) {
  background: var(--state-press);
}

/* The next profile rises in; the one you decided on leaves the way you sent it, without taking up room. */
.deal-enter-active {
  transition:
    opacity 0.45s var(--ease-out),
    transform 0.5s var(--ease-spring);
}
.deal-enter-from {
  opacity: 0;
  transform: translateY(24px);
}
/* The departing card's slim bar would stay pinned over the next person while the card flies off. */
.deal-leave-active :deep(.mini) {
  visibility: hidden;
}
/* While the page scrolls back up to the next person, their slim bar waits (see `settling`). */
.deck.settling :deep(.mini-bar) {
  opacity: 0;
  transition: none;
}
.deal-leave-active {
  position: absolute;
  inset: 0 0 auto;
  z-index: 4;
  background: var(--canvas);
  pointer-events: none;
  /* Only the keyframes below time the exit, so the card is gone as soon as it has flown. */
  transition: none;
}
.deck[data-leave="skip"] .deal-leave-active {
  animation: fly-left 0.38s cubic-bezier(0.4, 0, 0.6, 1) forwards;
}
.deck[data-leave="send"] .deal-leave-active {
  animation: lift-away 0.34s cubic-bezier(0.4, 0, 0.6, 1) forwards;
}
@keyframes fly-left {
  to {
    transform: translateX(-120%) rotate(-8deg);
    opacity: 0;
  }
}
@keyframes lift-away {
  to {
    transform: translateY(-40px);
    opacity: 0;
  }
}
.empty {
  min-height: 360px;
  justify-content: center;
}

@media (max-width: 720px) {
  .stage {
    margin: 0 calc(-1 * var(--space-4));
  }
  /* Clear the floating tab bar at the bottom. */
  .actions {
    bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + 6px);
    width: calc(100% - 2 * var(--space-4));
  }
}
@media (max-width: 600px) {
  .page-head p {
    display: none;
  }
  .actions {
    padding: 8px;
  }

  .actions .btn {
    padding: 0 12px;
  }
}
/* Pass, Skip and Save show only their icons until the bar has room for words (it didn't at 640 px). */
@media (max-width: 720px) {
  .compact-label {
    display: none;
  }
}
/* The narrowest phones: tighter buttons so "Show interest" still fits beside the three icons. */
@media (max-width: 360px) {
  .actions {
    gap: 2px;
    padding: 6px;
  }
  .actions .btn {
    padding: 0 9px;
    gap: 6px;
    letter-spacing: 0.02em;
    font-size: 12px;
  }
}
@media (max-width: 600px), (hover: none) {
  .keys {
    display: none;
  }
}
</style>
