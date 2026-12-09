<script setup lang="ts">
import { computed, ref } from "vue";
import { api } from "../../api/client.ts";
import { call } from "../../state/session.ts";
import { useToast } from "../../state/toast.ts";
import { MAX_NEEDED_SKILLS } from "../../../../src/concepts/skills.ts";
import PitchDetailsForm from "../../components/PitchDetailsForm.vue";
import PitchSlidesEditor from "../../components/PitchSlidesEditor.vue";
import SkillPicker from "../../components/SkillPicker.vue";
import type { Mine } from "./sections.ts";

/** A founder's pitch builder: the one-liner, slides, the details and the skills they need. */
const props = defineProps<{ mine: Mine }>();
const emit = defineEmits<{ changed: [] }>();

const { show } = useToast();

/** The one-liner shows in full on cards up to this length; longer pitches are allowed but get cut. */
const PITCH_LINE = 140;

const pitch = ref(props.mine.startupPitch ?? "");
const pitchError = ref<string | null>(null);
const needed = ref<string[]>([...props.mine.neededSkills]);
const neededError = ref<string | null>(null);
/** Which save is waiting on the server; both buttons wait, only that one shows the busy state. */
const busy = ref<"pitch" | "needed" | null>(null);

const neededChanged = computed(() => JSON.stringify(needed.value) !== JSON.stringify(props.mine.neededSkills));

async function savePitch() {
  pitchError.value = null;
  busy.value = "pitch";
  const result = await call("/profiles/set-pitch", (session) => api.profiles["set-pitch"]({ session, pitch: pitch.value }));
  busy.value = null;
  if (result.ok) {
    show("Pitch saved.");
    emit("changed");
  } else pitchError.value = result.message;
}

async function saveNeeded() {
  neededError.value = null;
  busy.value = "needed";
  const result = await call("/profiles/set-needed-skills", (session) =>
    api.profiles["set-needed-skills"]({ session, skills: needed.value }),
  );
  busy.value = null;
  if (result.ok) {
    show("Needed skills saved. Your recommendations are updating.");
    emit("changed");
  } else neededError.value = result.message;
}
</script>

<template>
  <div class="stack pitch-builder">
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
        <button class="btn" type="button" :disabled="busy !== null || !pitch.trim() || pitch === (mine.startupPitch ?? '')" :aria-busy="busy === 'pitch'" @click="savePitch">{{ busy === "pitch" ? "Saving…" : "Save one-liner" }}</button>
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
        <button class="btn" type="button" :disabled="busy !== null || !neededChanged" :aria-busy="busy === 'needed'" @click="saveNeeded">{{ busy === "needed" ? "Saving…" : "Save needed skills" }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pitch-builder .part {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.pitch-builder .part + .part {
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
</style>
