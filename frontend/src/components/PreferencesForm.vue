<script setup lang="ts">
import { onMounted, ref } from "vue";
import { api } from "../api/client.ts";
import { call } from "../state/session.ts";
import { useToast } from "../state/toast.ts";
import { HOURS, MAX_INTERESTS, MAX_SKILLS } from "../../../src/concepts/skills.ts";

/** "At least" choices: each range's lower bound (the lowest range, from 0, means any). */
const AT_LEAST = HOURS.filter((range) => range.min > 0);
import SkillPicker from "./SkillPicker.vue";
import TagInput from "./TagInput.vue";

const { show } = useToast();

const skills = ref<string[]>([]);
const interests = ref<string[]>([]);
const universities = ref<string[]>([]);
const distance = ref<number | null>(null);
const availability = ref<number | null>(null);
const error = ref<string | null>(null);
const busy = ref(false);
const loaded = ref(false);

onMounted(async () => {
  const result = await call<{
    skills: string[];
    interests: string[];
    universities: string[];
    distance: number | null;
    availability: number | null;
  }>("/recommendations/preferences", (session) => api.recommendations.preferences({ session }));
  if (result.ok) {
    skills.value = [...result.data.skills];
    interests.value = [...result.data.interests];
    universities.value = [...result.data.universities];
    distance.value = result.data.distance;
    availability.value = result.data.availability;
  } else error.value = result.message;
  loaded.value = true;
});

async function save() {
  busy.value = true;
  error.value = null;
  const result = await call("/recommendations/set-preferences", (session) =>
    api.recommendations["set-preferences"]({
      session,
      skills: skills.value,
      interests: interests.value,
      universities: universities.value,
      ...(typeof distance.value === "number" ? { distance: distance.value } : {}),
      ...(typeof availability.value === "number" ? { availability: availability.value } : {}),
    }),
  );
  busy.value = false;
  if (result.ok) show("Preferences saved. Your feed is updating.");
  else error.value = result.message;
}
</script>

<template>
  <form class="stack" @submit.prevent="save">
    <p class="hint">Matching preferences are used to find aspiring Founders and Builders who share your interests! A field that is left blank will not be filtered.</p>
    <SkillPicker id="pr-skills" v-model="skills" kind="skills" label="Skills you want" :max="MAX_SKILLS" />
    <SkillPicker id="pr-interests" v-model="interests" kind="interests" label="Interests you want to share" :max="MAX_INTERESTS" />
    <TagInput id="pr-unis" v-model="universities" label="Preferred universities" />
    <div class="grid2">
      <div class="field">
        <label for="pr-dist">Farthest distance (km)</label>
        <input id="pr-dist" v-model.number="distance" type="number" min="0" step="any" placeholder="No limit" />
      </div>
      <div class="field">
        <label for="pr-avail">Hours per week they should have</label>
        <select id="pr-avail" v-model="availability">
          <option :value="null">Any</option>
          <option v-for="range in AT_LEAST" :key="range.min" :value="range.min">At least {{ range.min }} hours</option>
          <!-- An older exact preference stays until another choice is saved. -->
          <option v-if="availability !== null && !AT_LEAST.some((range) => range.min === availability)" :value="availability">
            At least {{ availability }} hours
          </option>
        </select>
      </div>
    </div>
    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div class="row">
      <button class="btn" type="submit" :disabled="busy || !loaded" :aria-busy="busy">{{ busy ? "Saving…" : "Save preferences" }}</button>
    </div>
  </form>
</template>
