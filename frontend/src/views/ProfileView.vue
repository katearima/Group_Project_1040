<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { EyeOff, Pencil, X } from "lucide-vue-next";
import { api } from "../api/client.ts";
import { call, useSession } from "../state/session.ts";
import { useNav } from "../state/nav.ts";
import { useToast } from "../state/toast.ts";
import { type PublicProfile, ROLE_LABEL } from "../state/profiles.ts";
import { type MissingItem, listInWords, missingForPublish } from "../state/publishing.ts";
import { shortName } from "../../../src/concepts/names.ts";
import { MAX_NEEDED_SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
import { refreshMe } from "../state/me.ts";
import Avatar from "../components/Avatar.vue";
import AboutForm from "../components/AboutForm.vue";
import PersonProfile from "../components/PersonProfile.vue";
import GalleryEditor from "../components/GalleryEditor.vue";
import PitchDetailsForm from "../components/PitchDetailsForm.vue";
import PitchSlidesEditor from "../components/PitchSlidesEditor.vue";
import ProfilePicture from "../components/ProfilePicture.vue";
import PreferencesForm from "../components/PreferencesForm.vue";
import ProfileForm, { type ProfileData } from "../components/ProfileForm.vue";
import SkillPicker from "../components/SkillPicker.vue";
import Sticker from "../components/Sticker.vue";

type Mine = ProfileData & { profile: string; startupPitch: string | null; neededSkills: string[]; visible: boolean };

const { go } = useNav();
const { show } = useToast();
const { state } = useSession();

const mine = ref<Mine | null>(null);
const loaded = ref(false);
const error = ref<string | null>(null);
const editing = ref(false);
const pitch = ref("");
const pitchError = ref<string | null>(null);
const needed = ref<string[]>([]);
const neededError = ref<string | null>(null);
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
    needed.value = [...result.data.neededSkills];
  } else if (result.error === "NOT_FOUND") mine.value = null;
  else error.value = result.message;
  loaded.value = true;
}
onMounted(load);

/** The one-liner shows in full on cards up to this length; longer pitches are allowed but get cut. */
const PITCH_LINE = 140;

const isFounder = computed(() => mine.value?.role === "FOUNDER" || mine.value?.role === "BOTH");

/** What is still missing before the profile can be published (the same rule the server applies). */
const missing = computed(() => (mine.value ? missingForPublish(mine.value) : []));

/** Opens the form (or the pitch box) at the field that fixes a missing item. */
async function fix(item: MissingItem) {
  if (item.field !== "pitch") editing.value = true;
  // The details card swaps to the form with a short transition; wait for the field to exist.
  for (let tries = 0; tries < 20; tries++) {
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

/** Your profile exactly as other people see it: the location name, never the coordinates. */
const preview = computed<PublicProfile | undefined>(() => {
  const profile = mine.value;
  if (!profile) return undefined;
  return {
    role: profile.role,
    // Others only ever see your first name and last initial.
    name: shortName(profile.name),
    university: profile.university,
    major: profile.major,
    graduationYear: profile.graduationYear,
    skills: profile.skills,
    experience: profile.experience,
    interests: profile.interests,
    location: profile.location,
    availability: profile.availability,
    startupPitch: profile.startupPitch,
    neededSkills: profile.neededSkills,
  };
});

async function saved() {
  editing.value = false;
  show("Profile saved.");
  await Promise.all([load(), refreshMe()]);
}

const neededChanged = computed(
  () => mine.value !== null && JSON.stringify(needed.value) !== JSON.stringify(mine.value.neededSkills),
);

async function saveNeeded() {
  neededError.value = null;
  busy.value = true;
  const result = await call("/profiles/set-needed-skills", (session) =>
    api.profiles["set-needed-skills"]({ session, skills: needed.value }),
  );
  busy.value = false;
  if (result.ok) {
    show("Needed skills saved. Your recommendations are updating.");
    await load();
  } else neededError.value = result.message;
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

async function hide() {
  publishError.value = null;
  busy.value = true;
  const result = await call("/profiles/hide", (session) => api.profiles.hide({ session }));
  busy.value = false;
  if (result.ok) {
    show("Your profile is hidden from Discover. Existing matches can still view it.");
    await load();
  } else show(result.message, "error");
}
</script>

<template>
  <main class="page profile-page">
    <header class="page-head">
      <h1>Your profile</h1>
      <p>This is what powers your recommendations. Publish it to appear in other people's queues.</p>
    </header>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div v-else-if="!loaded" class="skeleton" style="height: 420px; border-radius: 20px" aria-busy="true"></div>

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
      <div class="column">
        <section v-if="!mine.visible" class="publish">
          <Sticker kind="rocket" tone="flame" :size="54" :rotate="14" :delay="0.3" style="right: 18px; top: -18px" />
          <h2>{{ missing.length ? "Your profile is a draft" : "Your profile is hidden" }}</h2>
          <template v-if="missing.length">
            <p>Before you can publish, add {{ listInWords(missing) }}.</p>
            <div class="todo">
              <button v-for="item in missing" :key="item.field" type="button" class="btn quiet small" @click="fix(item)">
                Add {{ item.label.replace(/^(a|at least one) /, "") }}
              </button>
            </div>
          </template>
          <p v-else>Everything is in place. Publishing makes you visible in Discover; existing matches can always view your profile.</p>
          <p v-if="publishError" class="alert" role="alert">{{ publishError }}</p>
          <button class="btn" type="button" :disabled="busy || missing.length > 0" @click="publish">Publish profile</button>
        </section>

        <section class="card">
          <div class="section-head">
            <div>
              <h2>Details</h2>
              <p class="muted">
                <span class="chip" :class="mine.visible ? 'good dot' : 'warn dot'">{{ mine.visible ? "Published" : "Hidden" }}</span>
                {{ ROLE_LABEL[mine.role] }}. Others see your location's name, never its exact coordinates.
              </p>
            </div>
            <div v-if="!editing" class="row wrap">
              <button v-if="mine.visible" class="btn quiet small" type="button" :disabled="busy" @click="hide">
                <EyeOff :size="14" aria-hidden="true" /> Unpublish profile
              </button>
              <button class="btn quiet small" type="button" @click="editing = true">
                <Pencil :size="14" aria-hidden="true" /> Edit
              </button>
            </div>
            <button v-else class="icon-btn" type="button" aria-label="Cancel editing" @click="editing = false">
              <X :size="18" aria-hidden="true" />
            </button>
          </div>
          <Transition name="swap" mode="out-in">
            <ProfileForm v-if="editing" key="form" :initial="mine" @saved="saved" />
            <dl v-else key="facts" class="facts">
              <div><dt>Name</dt><dd>{{ mine.name }}</dd></div>
              <div><dt>University</dt><dd>{{ mine.university }}</dd></div>
              <div v-if="mine.major"><dt>Studies</dt><dd>{{ mine.major }}</dd></div>
              <div><dt>Graduates</dt><dd>{{ mine.graduationYear }}</dd></div>
              <div><dt>Based near</dt><dd>{{ mine.location }}</dd></div>
              <div><dt>Hours per week</dt><dd>{{ hoursRange(mine.availability).label }}</dd></div>
              <div class="wide" :class="{ empty: mine.skills.length === 0 }">
                <dt>Skills</dt>
                <dd>{{ mine.skills.length ? mine.skills.join(", ") : "None yet. Add at least one to publish." }}</dd>
              </div>
              <div class="wide" :class="{ empty: mine.interests.length === 0 }">
                <dt>Interests</dt>
                <dd>{{ mine.interests.length ? mine.interests.join(", ") : "None yet. Add at least one to publish." }}</dd>
              </div>
            </dl>
          </Transition>
        </section>

        <section class="card">
          <h2>Profile picture</h2>
          <p class="muted">Upload a photo, or pick a drawn figure. You can switch any time.</p>
          <ProfilePicture />
        </section>

        <section v-if="isFounder" class="card stack pitch-builder">
          <div>
            <h2>Startup pitch</h2>
            <p class="muted">What are you building, and who do you need? It's the first thing builders read on your card.</p>
          </div>

          <div class="part">
            <h3>One-liner</h3>
            <div class="field">
              <label class="visually-hidden" for="pitch">Startup pitch in one sentence</label>
              <textarea id="pitch" v-model="pitch" rows="2" placeholder="Soil sensors that tell small farms exactly when to water."></textarea>
              <span class="char-count" :class="{ over: pitch.length > PITCH_LINE }">
                {{ pitch.length }}/{{ PITCH_LINE }}<template v-if="pitch.length > PITCH_LINE"> · longer pitches are cut short on cards</template>
              </span>
            </div>
            <p v-if="pitchError" class="alert" role="alert">{{ pitchError }}</p>
            <div class="row">
              <button class="btn" type="button" :disabled="busy || !pitch.trim() || pitch === (mine.startupPitch ?? '')" @click="savePitch">Save one-liner</button>
            </div>
          </div>

          <div class="part">
            <h3>Slides and screenshots</h3>
            <PitchSlidesEditor />
          </div>

          <div class="part">
            <h3>The details</h3>
            <PitchDetailsForm />
          </div>

          <div class="part">
            <h3>Skills you need</h3>
            <SkillPicker
              id="needed-skills"
              v-model="needed"
              kind="skills"
              label="Skills you need on your team"
              :max="MAX_NEEDED_SKILLS"
              hint="Builders see these on your pitch, and people who have them rank higher in your feed."
            />
            <p v-if="neededError" class="alert" role="alert">{{ neededError }}</p>
            <div class="row">
              <button class="btn" type="button" :disabled="busy || !neededChanged" @click="saveNeeded">Save needed skills</button>
            </div>
          </div>
        </section>

        <section v-if="mine.role !== 'BOTH'" class="card stack">
          <template v-if="!changingRole">
            <div class="section-head role-head">
              <div>
                <h2>{{ mine.role === "BUILDER" ? "Also a founder?" : "Also a builder?" }}</h2>
                <p class="muted">
                  {{ mine.role === "BUILDER" ? "Have a startup idea of your own?" : "Open to joining other startups too?" }}
                  You can be both a founder and a builder.
                </p>
              </div>
              <button class="btn quiet small" type="button" @click="startRoleChange">
                {{ mine.role === "BUILDER" ? "Also become a founder" : "Also become a builder" }}
              </button>
            </div>
          </template>
          <template v-else>
            <div>
              <h2>Become a founder and a builder</h2>
              <p class="muted">
                <template v-if="mine.role === 'BUILDER'">You'll now also be matched with other builders.</template>
                <template v-else>Other founders will see you're open to joining their startups too.</template>
                This change can't be undone.
                <template v-if="mine.role === 'BUILDER'">As a founder you need a startup pitch, so add one to confirm.</template>
              </p>
            </div>
            <div v-if="mine.role === 'BUILDER'" class="field">
              <label for="role-pitch">Startup pitch: what are you building, and who do you need?</label>
              <textarea id="role-pitch" v-model="rolePitch" placeholder="One or two sentences are enough."></textarea>
            </div>
            <p v-if="roleError" class="alert" role="alert">{{ roleError }}</p>
            <div class="row">
              <button class="btn quiet" type="button" :disabled="busy" @click="changingRole = false">Cancel</button>
              <button class="btn" type="button" :disabled="busy || (mine.role === 'BUILDER' && !rolePitch.trim())" @click="becomeBoth">
                Confirm
              </button>
            </div>
          </template>
        </section>

        <section class="card">
          <h2>About you</h2>
          <p class="muted">Optional extras shown on your profile. They don't change who you're matched with.</p>
          <AboutForm />
        </section>

        <section class="card">
          <h2>Gallery</h2>
          <p class="muted">Show what you've built, your team, or your prototype.</p>
          <GalleryEditor />
        </section>

        <section class="card">
          <h2>Matching preferences</h2>
          <PreferencesForm />
        </section>
      </div>

      <aside class="preview-side">
        <p class="label">How others see you</p>
        <div class="preview surface">
          <PersonProfile :user="state.username ?? ''" :profile="preview" :score="undefined" :live="false" />
        </div>
        <p class="preview-note muted">Others also see how well you fit what they're looking for.</p>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.pitch-builder .part {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
}
.pitch-builder h3 {
  margin: 0;
  font-size: 1.0625rem;
}
.char-count {
  align-self: flex-end;
  font-size: 12px;
  color: var(--muted);
}
.char-count.over {
  color: var(--notice);
}
.todo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}
.facts .wide {
  grid-column: 1 / -1;
}
.facts .empty {
  background: var(--notice-tint);
}
.facts .empty dd {
  color: var(--notice);
  font-weight: 400;
}
.profile-page {
  max-width: 1120px;
}
.split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: var(--space-6);
  align-items: start;
}
.column {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.card h2,
.publish h2 {
  margin-bottom: var(--space-1);
  font-size: 1.5rem;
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
.publish {
  position: relative;
  padding: var(--space-6);
  border-radius: var(--radius-card);
  background: var(--band);
}
.publish p {
  color: var(--muted);
  max-width: 50ch;
}
.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}
.section-head p {
  margin: var(--space-1) 0 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.role-head {
  margin-bottom: 0;
}
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-2);
  margin: 0;
}
.facts div {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--band);
}
.facts dt {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}
.facts dd {
  margin: 2px 0 0;
  color: var(--ink);
  font-weight: 500;
  overflow-wrap: anywhere;
}
.preview-side {
  position: sticky;
  top: 84px;
}
.preview {
  height: min(640px, calc(100dvh - 180px));
  overflow: hidden;
}
.preview-note {
  margin: var(--space-3) 0 0;
  font-size: var(--text-xs);
}
.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.25s var(--ease-out);
}
.swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.swap-leave-to {
  opacity: 0;
}
@media (max-width: 980px) {
  .split {
    grid-template-columns: 1fr;
  }
  .preview-side {
    position: static;
    order: -1;
  }
  .preview {
    height: 460px;
  }
}
</style>
