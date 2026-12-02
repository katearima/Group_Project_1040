<script setup lang="ts">
import { reactive, ref } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { Hammer, Layers, Lightbulb } from "lucide-vue-next";
import { HOURS, MAX_INTERESTS, MAX_SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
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

const props = defineProps<{ initial: ProfileData | null }>();
const emit = defineEmits<{ saved: [] }>();

const creating = props.initial === null;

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

/** Boston-area campuses, so most people never have to type coordinates. */
const PLACES = [
  { label: "MIT", location: "MIT campus", latitude: 42.3601, longitude: -71.0942 },
  { label: "Harvard", location: "Harvard campus", latitude: 42.377, longitude: -71.1167 },
  { label: "Northeastern", location: "Northeastern campus", latitude: 42.3398, longitude: -71.0892 },
  { label: "Boston University", location: "BU campus", latitude: 42.3505, longitude: -71.1054 },
  { label: "Tufts", location: "Tufts campus", latitude: 42.4075, longitude: -71.119 },
  { label: "Wellesley", location: "Wellesley campus", latitude: 42.2936, longitude: -71.3056 },
];
const place = ref("");
const customPlace = ref(!creating && !PLACES.some((each) => each.location === props.initial?.location));

function pickPlace() {
  const chosen = PLACES.find((each) => each.label === place.value);
  customPlace.value = place.value === "custom";
  if (!chosen) return;
  form.location = chosen.location;
  form.latitude = chosen.latitude;
  form.longitude = chosen.longitude;
  if (!form.university) form.university = chosen.label;
}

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
      <span class="hint">You can't change this later.</span>
    </fieldset>

    <div class="grid2">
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

    <SkillPicker id="pf-skills" v-model="form.skills" kind="skills" label="Skills" :max="MAX_SKILLS" hint="Pick from the list. If yours isn't there, type it and choose “Add”." />
    <SkillPicker id="pf-interests" v-model="form.interests" kind="interests" label="Interests" :max="MAX_INTERESTS" hint="Industries or problems you care about." />

    <div class="field">
      <label for="pf-exp">Experience and projects</label>
      <textarea id="pf-exp" v-model="form.experience" placeholder="Dorm energy dashboard: live power use for 12 dorms&#10;TA for a web programming class"></textarea>
      <span class="hint">One item per line. Each line shows as its own entry on your profile, so list what you've built or worked on.</span>
    </div>

    <div class="grid2">
      <div class="field">
        <label for="pf-place">Where are you based?</label>
        <select id="pf-place" v-model="place" @change="pickPlace">
          <option value="" disabled>{{ customPlace || initial ? "Change location…" : "Choose a campus…" }}</option>
          <option v-for="each in PLACES" :key="each.label" :value="each.label">{{ each.label }}</option>
          <option value="custom">Somewhere else</option>
        </select>
        <span class="hint">Used to rank people near you. Others only see how well you match.</span>
      </div>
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

    <div v-if="customPlace || form.location" class="grid2">
      <div class="field">
        <label for="pf-loc">Location name</label>
        <input id="pf-loc" v-model="form.location" type="text" required />
      </div>
      <div v-if="customPlace" class="grid2">
        <div class="field">
          <label for="pf-lat">Latitude</label>
          <input id="pf-lat" v-model.number="form.latitude" type="number" step="any" min="-90" max="90" />
        </div>
        <div class="field">
          <label for="pf-lng">Longitude</label>
          <input id="pf-lng" v-model.number="form.longitude" type="number" step="any" min="-180" max="180" />
        </div>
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
  outline: 2px solid var(--spark-cobalt);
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
