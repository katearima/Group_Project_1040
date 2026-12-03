<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { Hammer, Layers, Lightbulb } from "lucide-vue-next";
import { HOURS, MAX_INTERESTS, MAX_SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
import { campusFor } from "../state/places.ts";
import PlacePicker, { type Located } from "./PlacePicker.vue";
import SkillPicker from "./SkillPicker.vue";

export interface ProfileData {
  role: "FOUNDER" | "BUILDER" | "BOTH";
  name: string;
  university: string;
  major: string;
  graduationYear: number;
  skills: string[];
  experience: string;
  interests: string[];
  location: string;
  latitude: number;
  longitude: number;
  availability: number;
}

/**
 * Which fields to show. The Profile page edits one part per subpage, but every save still sends
 * the whole profile (`/profiles/update` takes all fields), filled from `initial` for the rest.
 */
export type ProfilePart = "all" | "basics" | "skills" | "interests";

const props = withDefaults(defineProps<{ initial: ProfileData | null; part?: ProfilePart }>(), { part: "all" });
const emit = defineEmits<{ saved: [] }>();

const creating = props.initial === null;
const shows = (part: Exclude<ProfilePart, "all">) => props.part === "all" || props.part === part;

const ROLES = [
  { value: "BUILDER", label: "Builder", note: "Looking for a startup to join", icon: Hammer },
  { value: "FOUNDER", label: "Founder", note: "Looking for teammates", icon: Lightbulb },
  { value: "BOTH", label: "Both", note: "Building something and open to joining", icon: Layers },
] as const;
const form = reactive<ProfileData>(
  props.initial
    ? { ...props.initial, skills: [...props.initial.skills], interests: [...props.initial.interests] }
    : {
        role: "BUILDER",
        name: "",
        university: "",
        major: "",
        graduationYear: new Date().getFullYear() + 1,
        skills: [],
        experience: "",
        interests: [],
        location: "",
        latitude: 42.3601,
        longitude: -71.0942,
        availability: 8,
      },
);

/**
 * Where you usually work from. It starts as your university's campus and follows the University
 * field until you pick a place yourself; a saved profile keeps its place.
 */
const followsUniversity = ref((creating || !props.initial?.location.trim()) && shows("basics"));
const located = computed<Located>({
  get: () => ({ location: form.location, latitude: form.latitude, longitude: form.longitude }),
  set: (place) => {
    Object.assign(form, place);
    followsUniversity.value = false;
  },
});
watch(
  () => form.university,
  (university) => {
    if (!followsUniversity.value) return;
    const campus = campusFor(university);
    form.location = campus?.name ?? "";
    if (campus) Object.assign(form, { latitude: campus.latitude, longitude: campus.longitude });
  },
  { immediate: true },
);

const error = ref<string | null>(null);
const busy = ref(false);

async function save() {
  busy.value = true;
  error.value = null;
  const { role, ...rest } = form;
  const body = {
    ...rest,
    graduationYear: Number(form.graduationYear),
    latitude: Number(form.latitude),
    longitude: Number(form.longitude),
    availability: Number(form.availability),
  };
  const result = creating
    ? await call("/profiles/create", (session) => api.profiles.create({ ...body, role, session }))
    : await call("/profiles/update", (session) => api.profiles.update({ ...body, session }));
  busy.value = false;
  if (result.ok) emit("saved");
  else error.value = result.message;
}
</script>

<template>
  <form class="stack" @submit.prevent="save">
    <fieldset v-if="creating" class="role">
      <legend>I am a…</legend>
      <div class="roles">
        <label v-for="option in ROLES" :key="option.value" class="role-card" :class="{ on: form.role === option.value }">
          <input v-model="form.role" class="visually-hidden" type="radio" name="role" :value="option.value" />
          <component :is="option.icon" :size="22" aria-hidden="true" />
          <span class="role-name">{{ option.label }}</span>
          <small>{{ option.note }}</small>
        </label>
      </div>
      <span class="hint">Later you can add the other role (become both), but not switch back.</span>
    </fieldset>

    <div v-if="shows('basics')" class="grid2">
      <div class="field">
        <label for="pf-name">Name</label>
        <input id="pf-name" v-model="form.name" type="text" required />
      </div>
      <div class="field">
        <label for="pf-uni">University</label>
        <input id="pf-uni" v-model="form.university" type="text" required />
      </div>
      <div class="field">
        <label for="pf-major">Major</label>
        <input id="pf-major" v-model="form.major" type="text" />
      </div>
      <div class="field">
        <label for="pf-year">Graduation year</label>
        <input id="pf-year" v-model.number="form.graduationYear" type="number" min="1900" step="1" required />
      </div>
    </div>

    <SkillPicker v-if="shows('skills')" id="pf-skills" v-model="form.skills" kind="skills" label="Skills" :max="MAX_SKILLS" hint="Pick from the list. If yours isn't there, type it and choose “Add”." />
    <SkillPicker v-if="shows('interests')" id="pf-interests" v-model="form.interests" kind="interests" label="Interests" :max="MAX_INTERESTS" hint="Industries or problems you care about." />

    <div v-if="shows('skills')" class="field">
      <label for="pf-exp">Experience and projects</label>
      <textarea id="pf-exp" v-model="form.experience" placeholder="Dorm energy dashboard: live power use for 12 dorms&#10;TA for a web programming class"></textarea>
      <span class="hint">One item per line. Each line shows as its own entry on your profile, so list what you've built or worked on.</span>
    </div>

    <div v-if="shows('basics')" class="grid2">
      <PlacePicker
        id="pf-place"
        v-model="located"
        label="Where you'll usually work from"
        hint="Filled in from your university; change it if you mostly work somewhere else. Others see this name, never a map position."
      />
      <div class="field">
        <label for="pf-avail">Hours per week you can give</label>
        <select id="pf-avail" v-model.number="form.availability" required>
          <option v-for="range in HOURS" :key="range.value" :value="range.value">{{ range.label }} hours</option>
          <!-- Older profiles stored an exact number; keep it until a range is chosen. -->
          <option v-if="!HOURS.some((range) => range.value === form.availability)" :value="form.availability">
            {{ hoursRange(form.availability).label }} hours ({{ form.availability }} saved)
          </option>
        </select>
        <span class="hint">A range is enough. It's matched against the hours people ask for.</span>
      </div>
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div class="row">
      <button class="btn" type="submit" :disabled="busy">{{ busy ? "Saving…" : creating ? "Create profile" : "Save changes" }}</button>
    </div>
  </form>
</template>

<style scoped>
.role {
  border: 0;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.role legend {
  margin-bottom: var(--space-2);
  font-weight: 500;
  font-size: var(--text-sm);
  color: var(--ink);
}
.roles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}
@media (max-width: 600px) {
  .roles {
    grid-template-columns: 1fr;
  }
}
.role-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--canvas);
  box-shadow: inset 0 0 0 1px var(--line-strong);
  color: var(--ink);
  cursor: pointer;
  transition:
    box-shadow var(--dur-fast) ease,
    background var(--dur-fast) ease,
    transform 0.25s var(--ease-spring);
}
.role-card:hover {
  background: var(--band);
}
.role-card.on {
  background: var(--canvas);
  box-shadow: inset 0 0 0 1.5px var(--ink), var(--shadow-card);
  transform: translateY(-2px);
}
.role-card:has(input:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.role-name {
  margin-top: var(--space-1);
  font-weight: 600;
}
.role-card small {
  color: var(--muted);
  font-size: var(--text-xs);
}
</style>
