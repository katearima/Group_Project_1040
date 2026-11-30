<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import ProfileDetails from "../components/ProfileDetails.vue";
import { roleLabel } from "../state/format.ts";

interface Shown {
  role: "FOUNDER" | "BUILDER" | "BOTH";
  name: string;
  university: string;
  major: string;
  graduationYear: number;
  skills: string[];
  experience: string;
  interests: string[];
  location: string;
  availability: number;
  startupPitch: string | null;
}

const props = defineProps<{ username: string }>();
const { from, go } = useNav();

const backLabel = computed(() =>
  from.value.name === "discover" ? "Back to Discover" : from.value.name === "messages" ? "Back to conversation" : "Back to Matches",
);

const person = ref<Shown | null>(null);
const loaded = ref(false);
const error = ref<string | null>(null);

async function load(other: string) {
  loaded.value = false;
  error.value = null;
  person.value = null;
  const result = await call<Shown>("/profiles/view", (session) => api.profiles.view({ session, other }));
  if (other !== props.username) return;
  if (result.ok) person.value = result.data;
  else error.value = result.message;
  loaded.value = true;
}
watch(() => props.username, load, { immediate: true });
</script>

<template>
  <main class="page">
    <button class="btn secondary small back" type="button" @click="go(from.name, from.id)">← {{ backLabel }}</button>
    <h1>{{ username }}'s profile</h1>
    <p class="lead">What {{ username }} shared about themselves.</p>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <p v-else-if="!loaded" class="muted" role="status">Loading…</p>

    <template v-else-if="person">
      <section class="card stack">
        <div class="row wrap">
          <h2 class="name">{{ person.name }}</h2>
          <span class="badge">{{ roleLabel(person.role) }}</span>
        </div>
        <ProfileDetails :profile="person" />
      </section>

      <section v-if="person.startupPitch" class="card stack pitch">
        <h2>Startup pitch</h2>
        <p>{{ person.startupPitch }}</p>
      </section>
    </template>
  </main>
</template>

<style scoped>
.card + .card {
  margin-top: var(--space-4);
}
.name {
  margin: 0;
  font-size: var(--text-xl);
}
.back {
  margin-bottom: var(--space-3);
}
</style>
