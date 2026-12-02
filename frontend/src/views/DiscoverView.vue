<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { Bookmark, Heart, RotateCcw, X } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { percent } from "../state/format.ts";
import { openChatWith } from "../state/chats.ts";
import { loadProfile, nameOf, profileOf, ROLE_LABEL } from "../state/profiles.ts";
import { type MissingItem, type PublishFields, listInWords, missingForPublish } from "../state/publishing.ts";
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
const matchWith = ref<string | null>(null);
const viewing = ref<string | null>(null);
const sheet = ref<InstanceType<typeof ProfileSheet> | null>(null);
/** Which way the top card leaves, so the motion shows what happened to it. */
const leaving = ref<"skip" | "send">("skip");

/*
 * The server feed keeps listing people you already showed interest in (Reactions 4 and 5 are
 * not built yet), so the queue hides them here. "Sent" is remembered per account across
 * reloads; skipping lasts for this visit only (passing from recommendations is deferred).
 */
const sentKey = computed(() => `matchmaker.sent.${state.username ?? ""}`);
function loadSent(): Set<string> {
  try {
    const raw = localStorage.getItem(sentKey.value);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}
const sent = ref<Set<string>>(loadSent());
function markSent(user: string) {
  sent.value = new Set([...sent.value, user]);
  try {
    localStorage.setItem(sentKey.value, JSON.stringify([...sent.value]));
  } catch {
    // Storage can be blocked; the person then only stays hidden until the next reload.
  }
}
const skipped = ref<string[]>([]);

/** People still to look at: unseen ones in feed order, then skipped ones in the order they were skipped. */
const queue = computed(() => {
  const eligible = feed.value.filter((each) => !sent.value.has(each.user) && !matched.value.has(each.user));
  const fresh = eligible.filter((each) => !skipped.value.includes(each.user));
  const later = skipped.value
    .map((user) => eligible.find((each) => each.user === user))
    .filter((each): each is Candidate => each !== undefined);
  return [...fresh, ...later];
});
/** Saved profiles still waiting for a decision, in server score order. */
const savedList = computed(() =>
  saved.value.filter((each) => !sent.value.has(each.user) && !matched.value.has(each.user)),
);
/** The three cards on the table, top card first. */
const deck = computed(() => queue.value.slice(0, 3));
const top = computed(() => deck.value[0] ?? null);
const upNext = computed(() => queue.value.slice(1, 5));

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
  } else error.value = result.message;
  loaded.value = true;
}

async function loadMine() {
  const mine = await call<PublishFields & { visible: boolean }>("/profiles/mine", (session) => api.profiles.mine({ session }));
  hasProfile.value = mine.ok;
  hasPublished.value = mine.ok ? mine.data.visible : false;
  missing.value = mine.ok ? missingForPublish(mine.data) : [];
}
usePolling(refresh, 10000);

/**
 * Publishes in one click. The button is only offered for a complete profile; if the server still
 * refuses (the profile changed in another tab), this names exactly what is missing and opens the
 * Profile page, where each missing item links to its field.
 */
async function publish() {
  publishing.value = true;
  const result = await call("/profiles/publish", (session) => api.profiles.publish({ session }));
  publishing.value = false;
  if (result.ok) {
    hasPublished.value = true;
    show("Your profile is live. Finding your first matches…");
    await refresh();
    return;
  }
  if (result.error === "UNAUTHORIZED") return;
  await loadMine();
  show(missing.value.length ? `Before you can publish, add ${listInWords(missing.value)}.` : result.message, "error");
  go("profile");
}

const deckEl = ref<HTMLElement | null>(null);
/** Focus the new top card; the departing card is still in the DOM while it animates out. */
async function focusTop() {
  await nextTick();
  const user = top.value?.user;
  if (user) deckEl.value?.querySelector<HTMLElement>(`.deck-card[data-user="${CSS.escape(user)}"]`)?.focus();
}

function skip(refocus = false) {
  const person = top.value;
  if (!person || working.value) return;
  leaving.value = "skip";
  skipped.value = [...skipped.value.filter((user) => user !== person.user), person.user];
  if (refocus) void focusTop();
}

/** ← skips only while the card itself has focus, not one of its buttons. */
function onCardKey(event: KeyboardEvent, index: number) {
  if (index !== 0 || event.target !== event.currentTarget) return;
  event.preventDefault();
  skip(true);
}

async function saveForLater() {
  const person = top.value;
  if (!person || working.value) return;
  working.value = true;
  const result = await call("/recommendations/see-later", (session) =>
    api.recommendations["see-later"]({ session, candidate: person.user }),
  );
  working.value = false;
  if (!result.ok) {
    show(result.message, "error");
    await refresh();
    return;
  }
  leaving.value = "send";
  feed.value = feed.value.filter((each) => each.user !== person.user);
  skipped.value = skipped.value.filter((user) => user !== person.user);
  if (!saved.value.some((each) => each.user === person.user)) {
    saved.value = [...saved.value, person].sort((a, b) => b.score - a.score);
  }
  show(`Saved ${nameOf(person.user)} for later.`);
  void refresh();
}

async function returnToFeed(user: string) {
  if (working.value) return;
  working.value = true;
  const result = await call("/recommendations/return-to-feed", (session) =>
    api.recommendations["return-to-feed"]({ session, candidate: user }),
  );
  working.value = false;
  if (!result.ok) {
    show(result.message, "error");
    await refresh();
    return;
  }
  show(`${nameOf(user)} returned to your Discover queue.`);
  await refresh();
}

function savedSummary(user: string): string {
  const profile = profileOf(user);
  if (!profile || profile === "missing") return "";
  if (profile.startupPitch) return profile.startupPitch;
  return `${ROLE_LABEL[profile.role]}, ${profile.university}`;
}

async function interested(targetUser?: string) {
  const user = targetUser ?? top.value?.user;
  if (!user || working.value) return;
  working.value = true;
  const result = await call<{ matched: boolean }>("/matching/show-interest", (session) =>
    api.matching["show-interest"]({ session, other: user }),
  );
  working.value = false;
  const name = nameOf(user);
  if (!result.ok) {
    if (result.error === "CONFLICT") {
      // Already decided (perhaps in another tab): take them out of the queue and move on.
      leaving.value = "skip";
      markSent(user);
      show(`You've already decided about ${name}, so they're out of your queue.`);
    } else {
      show(result.message, "error");
      await refresh();
    }
    return;
  }
  leaving.value = "send";
  markSent(user);
  if (interestedInMe.value.has(user)) {
    const rest = new Set(interestedInMe.value);
    rest.delete(user);
    interestedInMe.value = rest;
  }
  if (result.data.matched) matchWith.value = user;
  else show(`Interest sent to ${name}. You'll hear if they say yes.`);
}

function actFromSheet(action: "return" | "interested", user: string) {
  sheet.value?.close();
  setTimeout(() => {
    if (action === "return") void returnToFeed(user);
    else void interested(user);
  }, 280);
}

async function messageMatch() {
  const user = matchWith.value;
  matchWith.value = null;
  if (user) await openChatWith(user);
}

// Dragging the top card left skips; vertical movement is left to the profile's own scrolling.
const drag = ref({ x: 0, active: false });
let startX = 0;
let startY = 0;
let mode: "pending" | "drag" | null = null;
function onPointerDown(event: PointerEvent) {
  if ((event.target as HTMLElement).closest("button")) return;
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
          <p>One person at a time, best fit first. Scroll a card to read their pitch or what they've built.</p>
        </div>
        <div v-if="loaded && !error && hasPublished" class="subtabs" role="tablist" aria-label="Discover views">
          <button
            type="button"
            role="tab"
            class="subtab"
            :aria-selected="tab === 'queue'"
            @click="tab = 'queue'"
          >
            Queue <span class="count soft">{{ queue.length }}</span>
          </button>
          <button
            type="button"
            role="tab"
            class="subtab"
            :aria-selected="tab === 'saved'"
            @click="tab = 'saved'"
          >
            Saved for later <span class="count" :class="{ soft: savedList.length === 0 }">{{ savedList.length }}</span>
          </button>
        </div>
      </div>
    </header>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>

    <div v-else-if="!loaded" class="layout" aria-busy="true">
      <div class="stage band">
        <div class="deck">
          <div class="deck-card loading surface" data-depth="0">
            <div class="row" style="gap: 18px; padding: 24px">
              <div class="skeleton" style="width: 92px; height: 92px; border-radius: 50%"></div>
              <div style="flex: 1">
                <div class="skeleton" style="width: 40%; height: 22px; border-radius: 999px"></div>
                <div class="skeleton" style="width: 70%; height: 30px; margin-top: 10px"></div>
              </div>
            </div>
            <div class="skeleton" style="height: 150px; margin: 0 24px; border-radius: 18px"></div>
          </div>
        </div>
      </div>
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
          <span class="actions">
            <button
              class="btn quiet small"
              type="button"
              :disabled="working"
              @click="returnToFeed(person.user)"
            >
              <RotateCcw :size="14" aria-hidden="true" /> Return to queue
            </button>
            <button
              class="btn small"
              type="button"
              :disabled="working"
              @click="interested(person.user)"
            >
              <Heart :size="14" aria-hidden="true" /> Show interest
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
        <button class="btn" type="button" @click="go('profile')">Finish your profile</button>
      </template>
      <template v-else-if="hasPublished === false">
        <strong>Publish your profile to get recommendations</strong>
        <p>Your profile is currently hidden. Publish it to appear in Discover and see matches.</p>
        <button class="btn" type="button" :disabled="publishing" @click="publish">{{ publishing ? "Publishing…" : "Publish profile" }}</button>
      </template>
      <template v-else>
        <strong>You're all caught up</strong>
        <p>New people appear here as they publish. Widening your preferences can help.</p>
        <div class="row wrap" style="justify-content: center">
          <button v-if="savedList.length > 0" class="btn" type="button" @click="tab = 'saved'">
            Review saved ({{ savedList.length }})
          </button>
          <button class="btn quiet" type="button" @click="go('profile')">Adjust preferences</button>
        </div>
      </template>
    </div>

    <div v-else class="layout">
      <section class="stage band" aria-label="Recommended people">
        <div ref="deckEl" class="deck" :data-leave="leaving">
          <TransitionGroup name="deal">
            <article
              v-for="(person, index) in deck"
              :key="person.user"
              class="deck-card surface"
              :data-user="person.user"
              :data-depth="index"
              :class="{ dragging: index === 0 && drag.active }"
              :style="index === 0 && drag.x ? { transform: `translateX(${drag.x}px) rotate(${drag.x / 24}deg)` } : undefined"
              :tabindex="index === 0 ? 0 : -1"
              :aria-hidden="index === 0 ? undefined : 'true'"
              :inert="index !== 0"
              :aria-label="index === 0 ? `${nameOf(person.user)}, ${percent(person.score)} percent fit. Press the left arrow to skip.` : undefined"
              @keydown.left="onCardKey($event, index)"
              @pointerdown="index === 0 && onPointerDown($event)"
              @pointermove="index === 0 && onPointerMove($event)"
              @pointerup="onPointerUp"
              @pointercancel="onPointerUp"
            >
              <span v-if="index === 0" class="drag-hint" :style="{ opacity: hintOpacity }" aria-hidden="true">Skip</span>
              <PersonProfile
                :user="person.user"
                :profile="profileOf(person.user)"
                :score="person.score"
                :interested="interestedInMe.has(person.user)"
                :active="index === 0"
                :live="index === 0"
                :cue="index === 0"
                class="card-profile"
              />
              <footer class="card-foot">
                <button class="btn quiet large" type="button" :disabled="working || index !== 0" @click="skip()">
                  <X :size="18" aria-hidden="true" /> Skip
                </button>
                <button
                  class="btn quiet large save-btn"
                  type="button"
                  :disabled="working || index !== 0"
                  title="Save for later"
                  @click="saveForLater()"
                >
                  <Bookmark :size="18" aria-hidden="true" /> <span class="save-label">Save</span>
                </button>
                <button class="btn large" type="button" :disabled="working || index !== 0" @click="interested()">
                  <Heart :size="18" aria-hidden="true" /> {{ working && index === 0 ? "Sending…" : "Show interest" }}
                </button>
              </footer>
            </article>
          </TransitionGroup>
        </div>
        <p class="deck-foot">
          <span class="mono">{{ queue.length }} {{ queue.length === 1 ? "person" : "people" }} in your queue</span>
          <span class="mono keys">Drag left or press ← to skip</span>
        </p>
      </section>

      <aside class="rail">
        <button v-if="interestedInMe.size > 0" type="button" class="waiting rise" style="--i: 0" @click="go('matches')">
          <Sticker kind="heart" tone="flame" :size="42" :rotate="12" :delay="0.5" style="right: 16px; top: 14px" />
          <span class="label">Waiting on you</span>
          <span class="big">{{ interestedInMe.size }}</span>
          <span class="waiting-text">{{ interestedInMe.size === 1 ? "person is" : "people are" }} interested in you. Say yes back to match.</span>
          <span class="waiting-cta">Review in Matches</span>
        </button>
        <div v-if="upNext.length" class="next card rise" style="--i: 1">
          <h2 class="label">Up next</h2>
          <ul>
            <li v-for="person in upNext" :key="person.user">
              <Avatar :username="person.user" :size="32" />
              <span class="next-name">{{ nameOf(person.user) }}</span>
              <span class="mono pct">{{ percent(person.score) }}%</span>
              <span class="bar" aria-hidden="true"><i :style="{ width: `${percent(person.score)}%` }"></i></span>
            </li>
          </ul>
        </div>
      </aside>
    </div>

    <ProfileSheet
      v-if="viewing"
      ref="sheet"
      :user="viewing"
      :interested="interestedInMe.has(viewing)"
      @close="viewing = null"
    >
      <button class="btn quiet large" type="button" :disabled="working" @click="actFromSheet('return', viewing!)">
        <RotateCcw :size="17" aria-hidden="true" /> Return to queue
      </button>
      <button class="btn large" type="button" :disabled="working" @click="actFromSheet('interested', viewing!)">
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
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: var(--space-5);
  align-items: start;
}
.stage {
  padding: var(--space-6) var(--space-6) var(--space-4);
  border-radius: var(--radius-lg);
}
.deck {
  position: relative;
  height: min(600px, max(470px, calc(100dvh - 240px)));
  max-width: 580px;
  margin: 0 auto;
}
.deck-card {
  position: absolute;
  inset: 0 0 auto 0;
  height: calc(100% - 28px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  touch-action: pan-y;
  user-select: none;
  transform-origin: 50% 100%;
  transition:
    transform 0.5s var(--ease-spring),
    opacity 0.35s var(--ease-out),
    box-shadow 0.3s;
}
.deck-card[data-depth="0"] {
  z-index: 3;
}
.deck-card[data-depth="1"] {
  z-index: 2;
  transform: translateY(14px) scale(0.955);
}
.deck-card[data-depth="2"] {
  z-index: 1;
  transform: translateY(28px) scale(0.91);
  opacity: 0.6;
}
.deck-card[data-depth="1"] > *,
.deck-card[data-depth="2"] > * {
  opacity: 0;
  transition: opacity 0.2s;
}
.deck-card.dragging {
  transition: none;
  box-shadow: var(--shadow-lift);
}
.card-profile {
  flex: 1;
  min-height: 0;
}
.card-foot {
  flex: none;
  display: grid;
  grid-template-columns: auto auto 1fr;
  gap: 10px;
  padding: 14px 20px 18px;
  border-top: 1px solid var(--line);
  background: var(--canvas);
}
.drag-hint {
  position: absolute;
  top: 22px;
  right: 22px;
  z-index: 6;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  pointer-events: none;
}
.deck-foot {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  max-width: 580px;
  margin: var(--space-1) auto 0;
  color: var(--muted);
}

/* New cards are dealt in from behind; the top card leaves the way you sent it. */
.deal-enter-active {
  transition:
    opacity 0.45s var(--ease-out),
    transform 0.5s var(--ease-spring);
}
.deal-enter-from {
  opacity: 0;
  transform: translateY(44px) scale(0.86);
}
.deal-leave-active {
  z-index: 4 !important;
  pointer-events: none;
}
.deck[data-leave="skip"] .deal-leave-active {
  animation: fly-left 0.38s cubic-bezier(0.4, 0, 0.6, 1) forwards;
}
.deck[data-leave="send"] .deal-leave-active {
  animation: lift-away 0.34s cubic-bezier(0.4, 0, 0.6, 1) forwards;
}
@keyframes fly-left {
  to {
    transform: translateX(-140%) rotate(-16deg);
    opacity: 0;
  }
}
@keyframes lift-away {
  to {
    transform: translateY(-40px) scale(0.96);
    opacity: 0;
  }
}

.rail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.waiting {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: var(--space-5);
  border: 0;
  border-radius: var(--radius-card);
  background: var(--band);
  text-align: left;
  color: var(--ink);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.waiting:hover {
  background: var(--plate);
}
.big {
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 3.5rem;
  letter-spacing: -0.04em;
  line-height: 1;
}
.waiting-text {
  margin-top: var(--space-2);
  color: var(--muted);
  font-size: var(--text-sm);
}
.waiting-cta {
  margin-top: var(--space-3);
  font-weight: 500;
  font-size: var(--text-sm);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.next {
  padding: var(--space-5);
}
.next ul {
  list-style: none;
  margin: var(--space-2) 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.next li {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  gap: 10px;
  align-items: center;
}
.next-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--ink);
  font-size: var(--text-sm);
}
.pct {
  color: var(--muted);
}
.bar {
  grid-column: 2 / 4;
  height: 3px;
  margin-top: -8px;
  border-radius: 3px;
  background: var(--line);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--ink);
  transform-origin: left;
  animation: grow 0.9s var(--ease-out) 0.2s both;
}
@keyframes grow {
  from {
    transform: scaleX(0);
  }
}
.empty {
  min-height: 360px;
  justify-content: center;
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .rail {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }
}
@media (max-width: 600px) {
  .stage {
    padding: 10px 10px 6px;
    margin: 0 -10px;
  }
  .page-head p {
    display: none;
  }
  .deck {
    height: max(440px, min(590px, calc(100dvh - 268px)));
  }
  .deck-card {
    height: calc(100% - 28px);
  }
  .deck-foot {
    margin-top: 0;
  }
  .card-foot {
    grid-template-columns: auto auto 1fr;
    padding: 12px 14px 14px;
  }
  .card-foot .btn {
    padding: 0 12px;
  }
  .save-label {
    display: none;
  }
  .actions {
    width: 100%;
    padding-left: 58px;
  }
  .keys {
    display: none;
  }
}
@media (hover: none) {
  .keys {
    display: none;
  }
}
</style>
