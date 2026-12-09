<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ArrowLeft, SendHorizontal } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { ago } from "../state/format.ts";
import { loadProfile, nameOf } from "../state/profiles.ts";
import { usePolling } from "../state/polling.ts";
import Avatar from "../components/Avatar.vue";
import EmptyTiles from "../components/EmptyTiles.vue";
import ProfileSheet from "../components/ProfileSheet.vue";

interface Conversation {
  conversation: string;
  other: string;
  status: "OPEN" | "CLOSED";
}
interface Message {
  message: string;
  sender: string;
  content: string;
  sentAt: string;
}

const { route, go, replace } = useNav();
const { state } = useSession();

const conversations = ref<Conversation[]>([]);
const messages = ref<Message[]>([]);
const status = ref<"OPEN" | "CLOSED">("OPEN");
const loaded = ref(false);
const error = ref<string | null>(null);
const threadError = ref<string | null>(null);
/**
 * Unsent text is kept per conversation for this tab, so switching threads, a reload or a failed
 * send never loses what someone was typing, and one thread's draft never shows up in another.
 */
const draftKey = (id: string) => `matchmaker.draft.${state.username}.${id}`;
function readDraft(id: string | undefined): string {
  if (!id) return "";
  try {
    return sessionStorage.getItem(draftKey(id)) ?? "";
  } catch {
    return "";
  }
}
function keepDraft(id: string, text: string) {
  try {
    if (text.trim()) sessionStorage.setItem(draftKey(id), text);
    else sessionStorage.removeItem(draftKey(id));
  } catch {
    // Storage can be full or blocked; the draft then lives only in the field.
  }
}
const draft = ref(readDraft(route.value.id));
const sending = ref(false);
const log = ref<HTMLElement | null>(null);
const viewing = ref<string | null>(null);
/** Messages that arrived while the thread was open; only these pop in. */
const fresh = ref<Set<string>>(new Set());
let threadLoaded = false;

/** Phones show either the list or one conversation; wider screens show both side by side. */
const wide = window.matchMedia("(min-width: 721px)");
const isWide = ref(wide.matches);
const onWidth = () => (isWide.value = wide.matches);
onMounted(() => wide.addEventListener("change", onWidth));
onUnmounted(() => wide.removeEventListener("change", onWidth));

const active = computed(() => conversations.value.find((each) => each.conversation === route.value.id) ?? null);

watch(
  () => conversations.value.map((each) => each.other),
  (users) => users.forEach((user) => void loadProfile(user)),
);

async function refreshList() {
  const result = await call<{ conversations: Conversation[] }>("/chats/list", (session) => api.chats.list({ session }));
  if (result.ok) {
    conversations.value = result.data.conversations;
    error.value = null;
    loaded.value = true;
    // On wide screens with nothing chosen, open the first conversation so the page is never an empty
    // pane. It replaces the history entry, so Back still leaves Messages.
    if (isWide.value && !route.value.id && result.data.conversations.length > 0)
      replace("messages", result.data.conversations[0].conversation);
  } else error.value = result.message;
}

async function refreshThread() {
  const id = route.value.id;
  if (!id) return;
  const result = await call<{ messages: Message[]; status: "OPEN" | "CLOSED" }>("/chats/messages", (session) =>
    api.chats.messages({ session, conversation: id }),
  );
  if (id !== route.value.id) return;
  if (result.ok) {
    const before = new Set(messages.value.map((each) => each.message));
    const firstLoad = !threadLoaded;
    const grew = result.data.messages.length !== messages.value.length;
    if (threadLoaded) {
      const arrived = result.data.messages.filter((each) => !before.has(each.message)).map((each) => each.message);
      if (arrived.length) fresh.value = new Set([...fresh.value, ...arrived]);
    }
    messages.value = result.data.messages;
    status.value = result.data.status;
    threadError.value = null;
    threadLoaded = true;
    // Opening a thread jumps straight to the newest message; later arrivals glide in.
    if (grew) await scrollDown(!firstLoad);
  } else threadError.value = result.message;
}

async function scrollDown(smooth = false) {
  await nextTick();
  log.value?.scrollTo({ top: log.value.scrollHeight, behavior: smooth ? "smooth" : "auto" });
}

watch(draft, (text) => {
  if (route.value.id) keepDraft(route.value.id, text);
});

usePolling(async () => {
  await refreshList();
  await refreshThread();
}, 4000);

watch(
  () => route.value.id,
  async (id) => {
    draft.value = readDraft(id);
    messages.value = [];
    fresh.value = new Set();
    threadLoaded = false;
    threadError.value = null;
    await refreshThread();
    await scrollDown();
  },
);

async function send() {
  const id = route.value.id;
  const typed = draft.value;
  const content = typed.trim();
  if (!id || !content) return;
  sending.value = true;
  threadError.value = null;
  const result = await call("/chats/send", (session) => api.chats.send({ session, conversation: id, content }));
  sending.value = false;
  if (result.ok) {
    // Clear only what was sent: anything typed while the request was out stays in the draft.
    const now = route.value.id === id ? draft.value : readDraft(id);
    const rest = now.startsWith(typed) ? now.slice(typed.length).trimStart() : now;
    keepDraft(id, rest);
    if (route.value.id === id) draft.value = rest;
    await refreshThread();
    await scrollDown(true);
  } else {
    threadError.value = result.message;
    await refreshThread();
  }
}

const firstName = (user: string) => nameOf(user).split(/\s+/)[0];
</script>

<template>
  <main class="page messages">
    <h1 class="visually-hidden">Messages</h1>
    <!-- A failed refresh keeps the conversations already shown; the next poll retries. -->
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div v-if="!loaded" v-show="!error" class="skeleton" style="height: 520px; border-radius: 20px" role="status"><span class="visually-hidden">Loading conversations…</span></div>

    <div v-else-if="conversations.length === 0" class="empty">
      <EmptyTiles :names="['mo', 'ren', 'zia']" />
      <strong>No conversations yet</strong>
      <p>When you match with someone, a conversation opens here automatically.</p>
      <button class="btn quiet" type="button" @click="go('discover')">Find people</button>
    </div>

    <div v-else class="chat" :class="{ 'thread-open': !!route.id }">
      <nav class="people" aria-label="Conversations">
        <button
          v-for="each in conversations"
          :key="each.conversation"
          type="button"
          class="person"
          :aria-current="each.conversation === route.id ? 'true' : undefined"
          @click="go('messages', each.conversation)"
        >
          <Avatar :username="each.other" :size="40" />
          <span class="person-text">
            <b>{{ nameOf(each.other) }}</b>
            <small>{{ each.status === "CLOSED" ? "Conversation closed" : each.other }}</small>
          </span>
        </button>
      </nav>

      <section class="thread" aria-label="Conversation">
        <template v-if="active">
          <header class="thread-head">
            <button type="button" class="icon-btn bare back" aria-label="Back to conversations" @click="go('messages')">
              <ArrowLeft :size="18" aria-hidden="true" />
            </button>
            <button type="button" class="who" @click="viewing = active.other">
              <Avatar :username="active.other" :size="38" />
              <span>
                <b>{{ nameOf(active.other) }}</b>
                <small>{{ status === "CLOSED" ? "Conversation closed" : "View profile" }}</small>
              </span>
            </button>
          </header>
          <ol ref="log" class="log" aria-live="polite">
            <li v-if="messages.length === 0" class="none">
              <Avatar :username="active.other" :size="64" />
              <span>You matched with <b>{{ nameOf(active.other) }}</b>. Say hello and share what you're working on.</span>
            </li>
            <li
              v-for="(each, index) in messages"
              :key="each.message"
              class="bubble"
              :class="{
                mine: each.sender === state.username,
                joined: index > 0 && messages[index - 1].sender === each.sender,
                pop: fresh.has(each.message),
              }"
            >
              <span class="text">{{ each.content }}</span>
              <span class="time mono">{{ ago(each.sentAt) }}</span>
            </li>
          </ol>
          <p v-if="threadError" class="alert thread-alert" role="alert">{{ threadError }}</p>
          <p v-if="status === 'CLOSED'" class="alert info thread-alert">This conversation is closed because you unmatched. You can read it, but not reply.</p>
          <form v-else class="compose" @submit.prevent="send">
            <label class="visually-hidden" for="draft">Message {{ nameOf(active.other) }}</label>
            <input id="draft" v-model="draft" type="text" :placeholder="`Message ${firstName(active.other)}…`" autocomplete="off" />
            <button class="send" type="submit" :aria-label="sending ? 'Sending' : 'Send'" :disabled="sending || !draft.trim()" :aria-busy="sending">
              <SendHorizontal :size="18" aria-hidden="true" />
            </button>
          </form>
        </template>
        <p v-else class="muted pick">Choose a conversation.</p>
      </section>
    </div>

    <ProfileSheet v-if="viewing" :user="viewing" @close="viewing = null" />
  </main>
</template>

<style scoped>
.messages {
  max-width: 1120px;
}
/* The chat is the page: no frame around it, and it fills the window under the top bar. */
.messages:has(.chat) {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--bar-height));
  padding-top: var(--space-4);
  padding-bottom: var(--space-4);
}
.chat {
  flex: 1;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  min-height: 420px;
}
.people {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3) var(--space-3) var(--space-3) 0;
  border-right: 1px solid var(--line);
  overflow: auto;
}
.person {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 10px;
  border: 0;
  border-radius: 14px;
  background: none;
  text-align: left;
  color: var(--ink);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.person:hover,
.person[aria-current="true"] {
  background: var(--band);
}
.person-text {
  min-width: 0;
}
.person-text b,
.who b {
  display: block;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.person-text small,
.who small {
  display: block;
  color: var(--muted);
  font-size: var(--text-xs);
}
.thread {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.thread-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 12px 18px;
  border-bottom: 1px solid var(--line);
}
.who {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 4px 10px 4px 4px;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  text-align: left;
  color: var(--ink);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.who:hover {
  background: var(--band);
}
.back {
  display: none;
}
.log {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: var(--space-5) 18px;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: auto;
}
.none {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  max-width: 34ch;
  margin: auto;
  text-align: center;
  color: var(--muted);
}
.none b {
  color: var(--ink);
  font-weight: 500;
}
.pick {
  margin: auto;
}
.bubble {
  display: flex;
  flex-direction: column;
  align-self: flex-start;
  max-width: min(72%, 52ch);
  padding: 9px 15px;
  border-radius: 20px 20px 20px 6px;
  background: var(--band);
  color: var(--ink);
  overflow-wrap: anywhere;
}
.bubble.joined {
  margin-top: -3px;
}
.bubble.mine {
  align-self: flex-end;
  border-radius: 20px 20px 6px 20px;
  background: var(--tint-sky);
  color: var(--ink);
}
.bubble.pop {
  animation: pop 0.4s var(--ease-spring) both;
  transform-origin: 0 100%;
}
.bubble.mine.pop {
  transform-origin: 100% 100%;
}
.time {
  margin-top: 2px;
  font-size: 11px;
  opacity: 0.6;
}
.bubble.mine .time {
  text-align: right;
}
.thread-alert {
  margin: 0 18px 12px;
}
.compose {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border-top: 1px solid var(--line);
}
.compose input {
  flex: 1;
  min-width: 0;
  border-radius: var(--radius-pill);
  padding-left: 18px;
}
.send {
  display: grid;
  place-items: center;
  flex: none;
  width: 46px;
  height: 46px;
  border: 0;
  border-radius: 50%;
  background: var(--ink);
  color: var(--on-ink);
  cursor: pointer;
  transition:
    transform 0.15s var(--ease-spring),
    opacity 0.15s;
}
.send:active:not(:disabled) {
  transform: scale(0.9);
}
.send:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
/* Sending is working, not forbidden: stay solid and swap the arrow for the shared spinner. */
.send[aria-busy="true"] {
  opacity: 1;
  cursor: progress;
}
.send[aria-busy="true"] svg {
  display: none;
}
.send[aria-busy="true"]::before {
  content: "";
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: btn-spin 0.7s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .send[aria-busy="true"]::before {
    animation: none;
    border-right-color: currentColor;
    opacity: 0.6;
  }
}
@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.85) translateY(8px);
  }
}

/* Phones: the list and the open conversation take turns filling the screen. */
@media (max-width: 720px) {
  .messages:has(.chat) {
    height: calc(100dvh - var(--bar-height) - var(--bottom-nav-height) - env(safe-area-inset-bottom));
    padding-bottom: var(--space-2);
  }
  .chat {
    grid-template-columns: 1fr;
    min-height: 0;
  }
  .chat:not(.thread-open) .thread,
  .chat.thread-open .people {
    display: none;
  }
  .people {
    padding-right: 0;
    border-right: 0;
  }
  .back {
    display: inline-grid;
  }
}
</style>
