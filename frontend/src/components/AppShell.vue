<script setup lang="ts">
import { onMounted } from "vue";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { type RouteName, useNav } from "../state/nav.ts";
import DiscoverView from "../views/DiscoverView.vue";
import MatchesView from "../views/MatchesView.vue";
import MessagesView from "../views/MessagesView.vue";
import PersonView from "../views/PersonView.vue";
import ProfileView from "../views/ProfileView.vue";
import Avatar from "./Avatar.vue";
import NotificationBell from "./NotificationBell.vue";

const { state, signOut } = useSession();
const { route, from, go } = useNav();

const TABS: { name: RouteName; label: string }[] = [
  { name: "discover", label: "Discover" },
  { name: "matches", label: "Matches" },
  { name: "messages", label: "Messages" },
  { name: "profile", label: "Profile" },
];

/** Someone else's profile keeps the tab it was opened from highlighted. */
const tabOf = (name: RouteName): RouteName => (name === "person" ? from.value.name : name);

// A new account has no profile yet, so start there; everyone else starts on Discover.
onMounted(async () => {
  if (window.location.hash) return;
  const mine = await call("/profiles/mine", (session) => api.profiles.mine({ session }));
  if (!mine.ok && mine.error === "NOT_FOUND") go("profile");
});
</script>

<template>
  <header class="bar">
    <div class="inner">
      <button type="button" class="brand" @click="go('discover')">Startup Matchmaker</button>
      <nav aria-label="Main">
        <button
          v-for="tab in TABS"
          :key="tab.name"
          type="button"
          class="tab"
          :class="{ on: tabOf(route.name) === tab.name }"
          :aria-current="tabOf(route.name) === tab.name ? 'page' : undefined"
          @click="go(tab.name)"
        >
          {{ tab.label }}
        </button>
      </nav>
      <span class="spacer"></span>
      <NotificationBell />
      <span class="me"><Avatar :username="state.username ?? '?'" :size="30" /> {{ state.username }}</span>
      <button type="button" class="btn secondary small" @click="signOut">Sign out</button>
    </div>
  </header>

  <DiscoverView v-if="route.name === 'discover'" />
  <MatchesView v-else-if="route.name === 'matches'" />
  <MessagesView v-else-if="route.name === 'messages'" />
  <PersonView v-else-if="route.name === 'person' && route.id" :username="route.id" />
  <ProfileView v-else />

  <footer class="credits">
    Planet textures by <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a>,
    <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (cropped).
    Other textures by <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a>.
  </footer>
</template>

<style scoped>
.bar {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: 10;
}
.inner {
  max-width: 1000px;
  margin: 0 auto;
  padding: var(--space-3) var(--space-4);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.brand {
  border: 0;
  background: none;
  padding: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  color: var(--color-accent);
  cursor: pointer;
  letter-spacing: 0.02em;
}
nav {
  display: flex;
  gap: var(--space-1);
  margin-left: var(--space-3);
}
.tab {
  border: 0;
  background: none;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-weight: 500;
}
.tab:hover {
  background: #f3f0e6;
}
.tab.on {
  background: #eef1fc;
  color: var(--color-accent);
  font-weight: 700;
}
.me {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}
.credits {
  max-width: 1000px;
  margin: var(--space-6) auto 0;
  padding: var(--space-4);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  text-align: center;
}
.credits a {
  color: inherit;
}
@media (max-width: 900px) {
  .me {
    display: none;
  }
}
@media (max-width: 720px) {
  nav {
    order: 5;
    width: 100%;
    margin-left: 0;
  }
}
</style>
