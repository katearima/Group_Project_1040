<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { ChevronLeft } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { useToast } from "../state/toast.ts";
import { type MissingItem, missingForPublish } from "../state/publishing.ts";
import { refreshMe } from "../state/me.ts";
import Avatar from "../components/Avatar.vue";
import AboutForm from "../components/AboutForm.vue";
import GalleryEditor from "../components/GalleryEditor.vue";
import ProfilePicture from "../components/ProfilePicture.vue";
import PreferencesForm from "../components/PreferencesForm.vue";
import ProfileForm from "../components/ProfileForm.vue";
import ProfileOverview from "./profile/ProfileOverview.vue";
import ProfilePitch from "./profile/ProfilePitch.vue";
import ProfilePreview from "./profile/ProfilePreview.vue";
import ProfileRole from "./profile/ProfileRole.vue";
import ProfileVisibility from "./profile/ProfileVisibility.vue";
import { type Mine, type SectionId, profileSections } from "./profile/sections.ts";

const { route, go } = useNav();
const { show } = useToast();
const { state } = useSession();

const mine = ref<Mine | null>(null);
const loaded = ref(false);
const error = ref<string | null>(null);
/** Bumped on every load, so forms rebuild from the saved profile instead of keeping unsaved edits. */
const version = ref(0);

async function load() {
  const result = await call<Mine>("/profiles/mine", (session) => api.profiles.mine({ session }));
  error.value = null;
  if (result.ok) mine.value = result.data;
  else if (result.error === "NOT_FOUND") mine.value = null;
  else error.value = result.message;
  version.value++;
  loaded.value = true;
}
onMounted(load);

/** What is still missing before the profile can be published (the same rule the server applies). */
const missing = computed(() => (mine.value ? missingForPublish(mine.value) : []));
const sections = computed(() => (mine.value ? profileSections(mine.value, missing.value) : []));

/** The subpage in the URL (`#/profile/<id>`), or Overview when it is absent or not offered to you. */
const page = computed<SectionId>(() => {
  const id = route.value.name === "profile" ? route.value.id : undefined;
  return sections.value.find((section) => section.id === id)?.id ?? "overview";
});
const current = computed(() => sections.value.find((section) => section.id === page.value));
// Each subpage starts at the top, the way a new page would.
watch(page, () => window.scrollTo({ top: 0 }));
const formPart = computed(() => (page.value === "basics" || page.value === "skills" || page.value === "interests" ? page.value : null));

async function changed() {
  await Promise.all([load(), refreshMe()]);
}

async function saved() {
  show(mine.value ? "Profile saved." : "Profile created.");
  await changed();
}

/** Opens the subpage that fixes a missing item, and focuses its field once it is on screen. */
async function fix(item: MissingItem) {
  go("profile", item.page);
  for (let tries = 0; tries < 40; tries++) {
    await nextTick();
    const field = document.getElementById(item.field);
    if (field) {
      field.scrollIntoView({ behavior: "smooth", block: "center" });
      field.focus({ preventScroll: true });
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}
</script>

<template>
  <main class="page profile-page">
    <header class="page-head">
      <h1>Your profile</h1>
      <p>This is what powers your recommendations. Publish it to appear in other people's queues.</p>
    </header>

    <div v-if="error" class="alert" role="alert">
      <p>{{ error }}</p>
      <button class="btn quiet" type="button" @click="load()">Try again</button>
    </div>
    <div v-else-if="!loaded" class="skeleton" style="height: 420px; border-radius: 20px" role="status"><span class="visually-hidden">Loading your profile…</span></div>

    <section v-else-if="!mine" class="card create">
      <div class="create-head">
        <Avatar :username="state.username ?? '?'" :size="56" />
        <div>
          <h2>Create your profile</h2>
          <p class="muted">A few details about you, so we can find people you'd work well with.</p>
        </div>
      </div>
      <ProfileForm :initial="null" @saved="saved" />
    </section>

    <div v-else class="split">
      <nav class="menu" aria-label="Profile sections">
        <button
          v-for="section in sections"
          :key="section.id"
          type="button"
          class="menu-item"
          :aria-current="section.id === page ? 'page' : undefined"
          @click="go('profile', section.id)"
        >
          <component :is="section.icon" :size="17" aria-hidden="true" />
          <span>{{ section.label }}</span>
          <span v-if="section.missing" class="needs" aria-label="needed to publish"></span>
        </button>
        <p class="menu-status">
          <button type="button" class="status-link" title="Change who can see your profile" @click="go('profile', 'visibility')">
            <span class="chip" :class="mine.visible ? 'good dot' : 'warn dot'">{{ mine.visible ? "Visible" : missing.length ? "Draft" : "Hidden" }}</span>
          </button>
        </p>
      </nav>

      <div class="panel">
        <button v-if="page !== 'overview'" type="button" class="back" @click="go('profile')">
          <ChevronLeft :size="16" aria-hidden="true" /> Profile
        </button>
        <Transition name="swap" mode="out-in">
          <ProfileOverview
            v-if="page === 'overview'"
            key="overview"
            :mine="mine"
            :missing="missing"
            :sections="sections"
            @changed="changed"
            @fix="fix"
          />
          <ProfilePreview v-else-if="page === 'preview'" key="preview" :mine="mine" />
          <section v-else :key="page" class="card subpage">
            <h2>{{ current?.label }}</h2>
            <p class="muted lede">{{ current?.description }}</p>
            <ProfileForm v-if="formPart" :key="`${formPart}-${version}`" :initial="mine" :part="formPart" @saved="saved" />
            <ProfilePicture v-else-if="page === 'picture'" />
            <AboutForm v-else-if="page === 'about'" />
            <GalleryEditor v-else-if="page === 'gallery'" />
            <ProfilePitch v-else-if="page === 'pitch'" :mine="mine" @changed="changed" />
            <PreferencesForm v-else-if="page === 'preferences'" />
            <ProfileRole v-else-if="page === 'role'" :mine="mine" @changed="changed" />
            <ProfileVisibility v-else-if="page === 'visibility'" :mine="mine" :missing="missing" @changed="changed" @fix="fix" />
          </section>
        </Transition>
      </div>
    </div>
  </main>
</template>

<style scoped>
.profile-page {
  max-width: 1120px;
}
.create-head {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}
.create-head p {
  margin: 0;
}
.card h2 {
  margin-bottom: var(--space-1);
  font-size: 1.5rem;
}
.split {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
}
.menu {
  position: sticky;
  top: calc(var(--bar-height) + var(--space-4));
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 9px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-sm);
  text-align: left;
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}
.menu-item:hover {
  background: var(--band);
  color: var(--ink);
}
.menu-item[aria-current="page"] {
  background: var(--band);
  color: var(--ink);
  font-weight: 500;
}
.needs {
  width: 7px;
  height: 7px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--notice);
}
.menu-status {
  margin: var(--space-4) 0 0 12px;
}
.status-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}
.status-link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--radius-pill);
}
.back {
  display: none;
  align-items: center;
  gap: 2px;
  margin-bottom: var(--space-3);
  padding: 4px 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
}
.lede {
  margin: 0 0 var(--space-6);
}
.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.22s var(--ease-out);
}
.swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.swap-leave-to {
  opacity: 0;
}
/* Phones: the Overview list is the menu, and each subpage has a way back to it. */
@media (max-width: 760px) {
  .split {
    grid-template-columns: 1fr;
  }
  .menu {
    display: none;
  }
  .back {
    display: inline-flex;
  }
}
</style>
