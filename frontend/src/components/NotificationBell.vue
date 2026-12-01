<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { ago } from "../state/format.ts";
import { usePolling } from "../state/polling.ts";
import { Bell, X } from "lucide-vue-next";

interface Note {
  notification: string;
  message: string;
  link: string;
  createdAt: string;
  status: "UNREAD" | "READ";
}

const { goToLink } = useNav();
const open = ref(false);
const notes = ref<Note[]>([]);
const root = ref<HTMLElement | null>(null);
const error = ref<string | null>(null);

async function refresh() {
  const result = await call<{ notifications: Note[] }>("/notifications/list", (session) =>
    api.notifications.list({ session }),
  );
  if (result.ok) {
    notes.value = result.data.notifications;
    error.value = null;
  } else error.value = result.message;
}

usePolling(refresh, 8000);

const unread = () => notes.value.filter((note) => note.status === "UNREAD").length;

async function openNote(note: Note) {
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

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") open.value = false;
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
      @click="open = !open"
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
              <span class="msg">{{ note.message }}</span>
              <span class="time mono">{{ ago(note.createdAt) }}</span>
            </button>
            <button type="button" class="x" :aria-label="`Dismiss: ${note.message}`" @click="dismiss(note)">
              <X :size="15" aria-hidden="true" />
            </button>
          </li>
        </ul>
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
  flex-direction: column;
  gap: 2px;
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
.msg {
  font-size: var(--text-sm);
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
