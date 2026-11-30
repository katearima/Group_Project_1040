<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { useToast } from "../state/toast.ts";
import AvatarPicker from "../components/AvatarPicker.vue";
import PreferencesForm from "../components/PreferencesForm.vue";
import ProfileDetails from "../components/ProfileDetails.vue";
import ProfileForm, { type ProfileData } from "../components/ProfileForm.vue";
import { roleLabel } from "../state/format.ts";

type Mine = ProfileData & { profile: string; startupPitch: string | null; visible: boolean };

const { go } = useNav();
const { show } = useToast();

const mine = ref<Mine | null>(null);
const loaded = ref(false);
const error = ref<string | null>(null);
const editing = ref(false);
const pitch = ref("");
const pitchError = ref<string | null>(null);
const publishError = ref<string | null>(null);
const busy = ref(false);
/** Whether the "become both" confirmation is open, and the pitch a builder must add to confirm it. */
const changingRole = ref(false);
const rolePitch = ref("");
const roleError = ref<string | null>(null);

async function load() {
  const result = await call<Mine>("/profiles/mine", (session) => api.profiles.mine({ session }));
  if (result.ok) {
    mine.value = result.data;
    pitch.value = result.data.startupPitch ?? "";
  } else if (result.error === "NOT_FOUND") mine.value = null;
  else error.value = result.message;
  loaded.value = true;
}
onMounted(load);

const isFounder = computed(() => mine.value?.role === "FOUNDER" || mine.value?.role === "BOTH");

/** What is still missing before the profile can be published, in plain words. */
const missing = computed(() => {
  const profile = mine.value;
  if (!profile) return [];
  const list: string[] = [];
  if (!profile.name.trim()) list.push("a name");
  if (!profile.location.trim()) list.push("a location");
  if (profile.skills.length === 0) list.push("at least one skill");
  if (profile.interests.length === 0) list.push("at least one interest");
  if (isFounder.value && !profile.startupPitch) list.push("a startup pitch");
  return list;
});

async function saved() {
  editing.value = false;
  show("Profile saved.");
  await load();
}

async function savePitch() {
  pitchError.value = null;
  busy.value = true;
  const result = await call("/profiles/set-pitch", (session) => api.profiles["set-pitch"]({ session, pitch: pitch.value }));
  busy.value = false;
  if (result.ok) {
    show("Pitch saved.");
    await load();
  } else pitchError.value = result.message;
}

function startRoleChange() {
  changingRole.value = true;
  rolePitch.value = "";
  roleError.value = null;
}

/** Widens a founder or builder to both. A builder's pitch is saved in the same step. */
async function becomeBoth() {
  roleError.value = null;
  busy.value = true;
  const result = await call("/profiles/become-both", (session) =>
    api.profiles["become-both"]({ session, pitch: mine.value?.role === "BUILDER" ? rolePitch.value : "" }),
  );
  busy.value = false;
  if (result.ok) {
    changingRole.value = false;
    show("You're now both a founder and a builder. Your recommendations are updating.");
    await load();
  } else roleError.value = result.message;
}

async function publish() {
  publishError.value = null;
  busy.value = true;
  const result = await call("/profiles/publish", (session) => api.profiles.publish({ session }));
  busy.value = false;
  if (result.ok) {
    show("Your profile is live. Finding your first matches…");
    await load();
    go("discover");
  } else publishError.value = result.message;
}
</script>

<template>
  <main class="page">

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <p v-else-if="!loaded" class="muted" role="status">Loading…</p>

    <section v-else-if="!mine" class="card">
      <h2>Create your profile</h2>
      <ProfileForm :initial="null" @saved="saved" />
    </section>

    <template v-else>
      <section class="card stack">
        <div class="row wrap">
          <h2 class="name">{{ mine.name }}</h2>
          <span class="badge" :class="mine.visible ? 'good' : 'warn'">{{ mine.visible ? "Published" : "Draft, not visible yet" }}</span>
          <span class="badge">{{ roleLabel(mine.role) }}</span>
          <span class="spacer"></span>
          <button v-if="!editing" class="btn secondary small" type="button" @click="editing = true">Edit</button>
        </div>

        <ProfileDetails v-if="!editing" :profile="mine" />
        <ProfileForm v-else :initial="mine" @saved="saved" />
      </section>

      <section v-if="mine.role !== 'BOTH'" class="card stack role">
        <template v-if="!changingRole">
          <div class="row wrap">
            <p class="muted grow">
              {{ mine.role === "BUILDER" ? "Have a startup idea of your own?" : "Open to joining other startups too?" }}
              You can be both a founder and a builder.
            </p>
            <button class="btn secondary small" type="button" @click="startRoleChange">
              {{ mine.role === "BUILDER" ? "Also become a founder" : "Also become a builder" }}
            </button>
          </div>
        </template>
        <template v-else>
          <h2>Become a founder and a builder</h2>
          <p class="muted">
            You'll now be matched with both founders and builders. This change can't be undone.
            <template v-if="mine.role === 'BUILDER'">As a founder you need a startup pitch, so add one to confirm.</template>
          </p>
          <div v-if="mine.role === 'BUILDER'" class="field">
            <label for="role-pitch">Startup pitch: what are you building, and who do you need?</label>
            <textarea id="role-pitch" v-model="rolePitch" placeholder="One or two sentences are enough."></textarea>
          </div>
          <p v-if="roleError" class="alert" role="alert">{{ roleError }}</p>
          <div class="row">
            <button class="btn secondary" type="button" :disabled="busy" @click="changingRole = false">Cancel</button>
            <button class="btn" type="button" :disabled="busy || (mine.role === 'BUILDER' && !rolePitch.trim())" @click="becomeBoth">
              Confirm
            </button>
          </div>
        </template>
      </section>

      <section v-if="isFounder" class="card stack pitch">
        <h2>Startup pitch</h2>
        <div class="field">
          <label for="pitch">What are you building, and who do you need?</label>
          <textarea id="pitch" v-model="pitch" placeholder="One or two sentences are enough."></textarea>
        </div>
        <p v-if="pitchError" class="alert" role="alert">{{ pitchError }}</p>
        <div class="row"><button class="btn secondary" type="button" :disabled="busy || !pitch.trim()" @click="savePitch">Save pitch</button></div>
      </section>

      <section v-if="!mine.visible" class="card stack publish">
        <p class="muted">Your profile is how you appear to others on Startup Matchmaker. Publish it to start matching! (You will only be shown profiles with a complementary role to your role.)</p>
        <p v-if="missing.length" class="muted">Before you can publish, add {{ missing.join(", ") }}.</p>
        <p v-if="publishError" class="alert" role="alert">{{ publishError }}</p>
        <div class="row"><button class="btn" type="button" :disabled="busy || missing.length > 0" @click="publish">Publish profile</button></div>
      </section>

      <h2 class="section-title">Your avatar</h2>
      <section class="card"><AvatarPicker /></section>

      <h2 class="section-title">Matching preferences</h2>
      <section class="card"><PreferencesForm /></section>
    </template>
  </main>
</template>

<style scoped>
.card + .card {
  margin-top: var(--space-4);
}
.grow {
  flex: 1;
  margin: 0;
  min-width: 200px;
}
.name {
  margin: 0;
  font-size: var(--text-xl);
}
</style>
