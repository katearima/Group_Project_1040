<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { Compass, LogOut, MessageCircle, UserRound, UsersRound } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { type RouteName, useNav } from "../state/nav.ts";
import DiscoverView from "../views/DiscoverView.vue";
import MatchesView from "../views/MatchesView.vue";
import MessagesView from "../views/MessagesView.vue";
import ProfileView from "../views/ProfileView.vue";
import Avatar from "./Avatar.vue";
import BrandMark from "./BrandMark.vue";
import NotificationBell from "./NotificationBell.vue";

const { state, signOut } = useSession();
const { route, go } = useNav();

const TABS: { name: RouteName; label: string; icon: typeof Compass }[] = [
  { name: "discover", label: "Discover", icon: Compass },
  { name: "matches", label: "Matches", icon: UsersRound },
  { name: "messages", label: "Messages", icon: MessageCircle },
  { name: "profile", label: "Profile", icon: UserRound },
];

// A new account has no profile yet, so start there; everyone else starts on Discover.
onMounted(async () => {
  if (window.location.hash) return;
  const mine = await call("/profiles/mine", (session) => api.profiles.mine({ session }));
  if (!mine.ok && mine.error === "NOT_FOUND") go("profile");
});

// Pages pin things just under the sticky top bar, so its height is kept in `--bar-height`.
const bar = ref<HTMLElement | null>(null);
let barObserver: ResizeObserver | undefined;
onMounted(() => {
  if (!bar.value) return;
  barObserver = new ResizeObserver(() => {
    const height = bar.value?.offsetHeight ?? 0;
    document.documentElement.style.setProperty("--bar-height", `${height}px`);
  });
  barObserver.observe(bar.value);
});
onUnmounted(() => barObserver?.disconnect());

// The active tab sits on a pill that slides between tabs.
const nav = ref<HTMLElement | null>(null);
const pill = ref({ x: 0, y: 0, w: 0, h: 0, ready: false });
function placePill() {
  const active = nav.value?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!active || !active.offsetWidth) return;
  pill.value = { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight, ready: true };
}
let observer: ResizeObserver | undefined;
onMounted(() => {
  void document.fonts?.ready.then(placePill);
  placePill();
  if (nav.value) {
    observer = new ResizeObserver(placePill);
    observer.observe(nav.value);
  }
});
onUnmounted(() => observer?.disconnect());
watch(
  () => route.value.name,
  async () => {
    await nextTick();
    placePill();
  },
);
</script>

<template>
  <header ref="bar" class="bar">
    <button type="button" class="brand" aria-label="MatchUP" @click="go('discover')">
      <BrandMark />
      <span>MatchUP</span>
    </button>
    <nav ref="nav" aria-label="Main" class="tabs">
      <span
        class="pill"
        :class="{ ready: pill.ready }"
        :style="{ width: `${pill.w}px`, height: `${pill.h}px`, transform: `translate(${pill.x}px, ${pill.y}px)` }"
        aria-hidden="true"
      ></span>
      <button
        v-for="tab in TABS"
        :key="tab.name"
        type="button"
        class="tab"
        :aria-current="route.name === tab.name ? 'page' : undefined"
        @click="go(tab.name)"
      >
        <component :is="tab.icon" class="tab-icon" :size="19" :stroke-width="1.8" aria-hidden="true" />
        <span class="dot" aria-hidden="true"></span>
        <span>{{ tab.label }}</span>
      </button>
    </nav>
    <span class="spacer"></span>
    <NotificationBell />
    <!-- Your picture and username open the Profile tab. -->
    <button type="button" class="me" aria-label="Your profile" title="Your profile" @click="go('profile')">
      <Avatar :username="state.username ?? '?'" :size="30" />
      <span class="me-name">{{ state.username }}</span>
    </button>
    <button type="button" class="icon-btn bare" aria-label="Sign out" title="Sign out" @click="signOut">
      <LogOut :size="18" aria-hidden="true" />
    </button>
  </header>

  <div class="body">
    <Transition name="view" mode="out-in">
      <DiscoverView v-if="route.name === 'discover'" key="discover" />
      <MatchesView v-else-if="route.name === 'matches'" key="matches" />
      <MessagesView v-else-if="route.name === 'messages'" key="messages" />
      <ProfileView v-else key="profile" />
    </Transition>
  </div>
</template>

<style scoped>
.bar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 12px var(--space-6);
  background: var(--bar-glass);
  backdrop-filter: saturate(1.3) blur(14px);
  -webkit-backdrop-filter: saturate(1.3) blur(14px);
  border-bottom: 1px solid var(--line);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-right: var(--space-4);
  border: 0;
  background: none;
  padding: 0;
  font-weight: 600;
  font-size: 15px;
  letter-spacing: -0.01em;
  color: var(--ink);
  white-space: nowrap;
  cursor: pointer;
}
.tabs {
  position: relative;
  display: flex;
  gap: 2px;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: var(--band);
}
.pill {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: var(--radius-pill);
  background: var(--canvas);
  box-shadow: var(--shadow-card);
  opacity: 0;
}
.pill.ready {
  opacity: 1;
  transition:
    transform 0.45s var(--ease-spring),
    width 0.45s var(--ease-spring);
}
.tab {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  color: var(--muted);
  font-weight: 500;
  font-size: var(--text-sm);
  cursor: pointer;
  transition: color var(--dur-fast) ease;
}
.tab:hover,
.tab[aria-current="page"] {
  color: var(--ink);
}
.tab-icon {
  display: none;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--spark-flame);
  opacity: 0;
  transform: scale(0);
  transition:
    opacity 0.2s,
    transform 0.3s var(--ease-spring);
}
.tab[aria-current="page"] .dot {
  opacity: 1;
  transform: scale(1);
}
.me {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--hit);
  margin-left: var(--space-1);
  padding: 0 10px 0 4px;
  border: 0;
  border-radius: 999px;
  background: none;
  font: inherit;
  font-weight: 500;
  font-size: var(--text-sm);
  color: var(--ink);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.me:hover {
  background: var(--state-hover);
}
.me:active {
  background: var(--state-press);
}

/* Page changes: the old page fades up and out, the new one rises in. */
.view-enter-active {
  transition:
    opacity 0.38s var(--ease-enter),
    transform 0.38s var(--ease-enter);
}
.view-leave-active {
  transition:
    opacity 0.12s ease-in,
    transform 0.12s ease-in;
}
.view-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.view-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 980px) {
  .me-name,
  .brand span {
    display: none;
  }
}

/* Phones: the tabs float as a pill bar at the bottom, like a native app. */
@media (max-width: 720px) {
  .bar {
    padding: 10px var(--space-4);
    background: var(--canvas);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .brand span {
    display: inline;
  }
  .me {
    display: none;
  }
  .tabs {
    position: fixed;
    left: 10px;
    right: 10px;
    bottom: calc(10px + env(safe-area-inset-bottom));
    z-index: 30;
    justify-content: space-between;
    background: var(--canvas);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-lift);
  }
  .pill {
    background: var(--band);
    box-shadow: none;
  }
  .tab {
    flex: 1;
    flex-direction: column;
    gap: 2px;
    height: 52px;
    padding: 0;
    font-size: 11px;
    justify-content: center;
  }
  .tab-icon {
    display: block;
  }
  .dot {
    display: none;
  }
  .body {
    padding-bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom));
  }
}
</style>
