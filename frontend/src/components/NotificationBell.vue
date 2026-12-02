<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { ago } from "../state/format.ts";
import { usePolling } from "../state/polling.ts";
import { loadProfile, nameOf } from "../state/profiles.ts";
import { Bell, X } from "lucide-vue-next";
import Avatar from "./Avatar.vue";

interface Note {
  notification: string;
  /** Who caused it; empty for notifications from before actors were recorded. */
  actor: string;
  message: string;
  /** A short excerpt, such as the start of a chat message; empty for none. */
  preview: string;
  link: string;
  createdAt: string;
  status: "UNREAD" | "READ";
}

const { goToLink } = useNav();
const open = ref(false);
const notes = ref<Note[]>([]);
const root = ref<HTMLElement | null>(null);
const error = ref<string | null>(null);

/** The newest notification that arrived since the last poll, shown briefly as a preview card. */
const incoming = ref<Note | null>(null);
let incomingTimer: ReturnType<typeof setTimeout> | undefined;
/** Notifications already seen; null until the first load, so old ones never pop up. */
let seen: Set<string> | null = null;

/** The headline for a notification: names the person when we know who it was. */
function headline(note: Note): string {
  if (!note.actor) return note.message;
  const name = nameOf(note.actor);
  switch (note.message) {
    case "Someone is interested in you!":
      return `${name} is interested in you`;
    case "It's a match!":
      return `It's a match with ${name}!`;
    case "You have a new message!":
      return `${name} sent you a message`;
    default:
      return `${name}: ${note.message}`;
  }
}

function showIncoming(note: Note) {
  incoming.value = note;
  clearTimeout(incomingTimer);
  incomingTimer = setTimeout(() => (incoming.value = null), 6000);
}

async function refresh() {
  const result = await call<{ notifications: Note[] }>("/notifications/list", (session) =>
    api.notifications.list({ session }),
  );
  if (!result.ok) {
    error.value = result.message;
    return;
  }
  notes.value = result.data.notifications;
  error.value = null;
  // Load each sender's profile once, so their display name ("Lena O.") replaces the username.
  for (const actor of new Set(notes.value.map((note) => note.actor).filter(Boolean))) void loadProfile(actor);
  const fresh = seen ? notes.value.filter((note) => note.status === "UNREAD" && !seen!.has(note.notification)) : [];
  seen = new Set(notes.value.map((note) => note.notification));
  if (fresh.length > 0 && !open.value) showIncoming(fresh[0]!);
}

usePolling(refresh, 8000);

const unread = () => notes.value.filter((note) => note.status === "UNREAD").length;

async function openNote(note: Note) {
  incoming.value = null;
  if (note.status === "UNREAD") {
    await call("/notifications/mark-read", (session) =>
      api.notifications["mark-read"]({ session, notification: note.notification }),
    );
    await refresh();
  }
  open.value = false;
  goToLink(note.link);
}

async function dismiss(note: Note) {
  const result = await call("/notifications/dismiss", (session) =>
    api.notifications.dismiss({ session, notification: note.notification }),
  );
  if (!result.ok) error.value = result.message;
  await refresh();
}

function toggle() {
  open.value = !open.value;
  if (open.value) incoming.value = null;
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    open.value = false;
    incoming.value = null;
  }
}

function outside(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false;
}
onMounted(() => {
  document.addEventListener("click", outside);
  document.addEventListener("keydown", onKey);
});
onUnmounted(() => {
  document.removeEventListener("click", outside);
  document.removeEventListener("keydown", onKey);
  clearTimeout(incomingTimer);
});
</script>

<template>
  <div ref="root" class="bell">
    <button
      type="button"
      class="icon-btn"
      :class="{ active: open }"
      :aria-expanded="open"
      aria-haspopup="true"
      :aria-label="unread() > 0 ? `Notifications, ${unread()} unread` : 'Notifications'"
      title="Notifications"
      @click="toggle"
    >
      <Bell :size="18" aria-hidden="true" />
      <span v-if="unread() > 0" class="badge" aria-hidden="true">{{ unread() > 9 ? "9+" : unread() }}</span>
    </button>
    <Transition name="pop">
      <div v-if="open" class="panel" role="region" aria-label="Notifications">
        <header class="head">
          <h2>Notifications</h2>
          <span v-if="unread() > 0" class="count">{{ unread() }}</span>
        </header>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p v-if="notes.length === 0" class="muted empty-note">Nothing yet. New interest, matches and messages show up here.</p>
        <ul v-else>
          <li v-for="note in notes" :key="note.notification" :class="{ unread: note.status === 'UNREAD' }">
            <button type="button" class="open" @click="openNote(note)">
              <Avatar v-if="note.actor" :username="note.actor" :size="32" class="who" />
              <span class="text">
                <span class="msg">{{ headline(note) }}</span>
                <span v-if="note.preview" class="preview">“{{ note.preview }}”</span>
                <span class="time mono">{{ ago(note.createdAt) }}</span>
              </span>
            </button>
            <button type="button" class="x" :aria-label="`Dismiss: ${headline(note)}`" @click="dismiss(note)">
              <X :size="15" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </div>
    </Transition>
    <Transition name="peek">
      <div v-if="incoming && !open" class="peek" role="status" aria-live="polite">
        <button type="button" class="peek-open" @click="openNote(incoming)">
          <Avatar v-if="incoming.actor" :username="incoming.actor" :size="36" />
          <span class="text">
            <span class="msg strong">{{ headline(incoming) }}</span>
            <span v-if="incoming.preview" class="preview">“{{ incoming.preview }}”</span>
          </span>
        </button>
        <button type="button" class="x" aria-label="Close preview" @click="incoming = null">
          <X :size="15" aria-hidden="true" />
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.bell {
  position: relative;
}
.icon-btn.active {
  background: var(--band);
}
.badge {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: var(--radius-pill);
  box-shadow: 0 0 0 2px var(--canvas);
  background: var(--spark-flame);
  color: #fff;
  font-size: 10.5px;
  font-weight: 600;
  display: inline-grid;
  place-items: center;
}
.panel {
  position: absolute;
  right: 0;
  top: calc(100% + 10px);
  z-index: 40;
  width: min(360px, calc(100vw - 24px));
  padding: var(--space-2);
  background: var(--canvas);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-float);
  transform-origin: top right;
}
@media (max-width: 720px) {
  .panel {
    position: fixed;
    top: 60px;
    right: 12px;
  }
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3) var(--space-3);
}
.head h2 {
  margin: 0;
  font-size: var(--text-lg);
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 360px;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
li {
  display: flex;
  align-items: stretch;
  border-radius: var(--radius-sm);
  transition: background var(--dur-fast) ease;
}
li:hover,
li.unread {
  background: var(--band);
}
.open {
  position: relative;
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-6);
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  text-align: left;
  color: var(--ink);
  cursor: pointer;
}
li.unread .open::before {
  content: "";
  position: absolute;
  left: 10px;
  top: 19px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--spark-flame);
}
.text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.msg {
  font-size: var(--text-sm);
}
.preview {
  font-size: var(--text-sm);
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.strong {
  font-weight: 600;
}
.peek {
  position: absolute;
  right: 0;
  top: calc(100% + 10px);
  z-index: 41;
  display: flex;
  align-items: stretch;
  width: min(340px, calc(100vw - 24px));
  padding: var(--space-1);
  background: var(--canvas);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-float);
}
@media (max-width: 720px) {
  .peek {
    position: fixed;
    top: 60px;
    right: 12px;
  }
}
.peek-open {
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 0;
  background: none;
  text-align: left;
  color: var(--ink);
  cursor: pointer;
  border-radius: var(--radius-sm);
}
.peek-open:hover {
  background: var(--band);
}
.peek-enter-active,
.peek-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.3s var(--ease-out);
}
.peek-enter-from,
.peek-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .peek-enter-active,
  .peek-leave-active {
    transition: opacity 0.2s ease;
  }
  .peek-enter-from,
  .peek-leave-to {
    transform: none;
  }
}
li.unread .msg {
  font-weight: 600;
}
.time {
  color: var(--muted);
}
.x {
  display: inline-grid;
  place-items: center;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--faint);
  cursor: pointer;
}
.x:hover {
  color: var(--ink);
}
.empty-note {
  margin: var(--space-2) var(--space-3) var(--space-3);
  font-size: var(--text-sm);
}
.pop-enter-active,
.pop-leave-active {
  transition:
    opacity var(--dur-fast) ease,
    transform 0.2s var(--ease-out);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>
