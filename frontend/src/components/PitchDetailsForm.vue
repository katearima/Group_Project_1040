<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { MAX_PITCH_ANSWER, MAX_ROLE_LENGTH, MAX_ROLES_OPEN, MAX_TEAM_SIZE } from "../../../src/concepts/prompts.ts";
import { EMPTY_INTRODUCTION, type PitchDetails, introductionOf, loadIntroduction, pitchDetailsOf, savePitchDetails } from "../state/extras.ts";
import { useSession } from "../state/session.ts";
import { useToast } from "../state/toast.ts";
import TagInput from "./TagInput.vue";

/** A founder's pitch beyond the one-liner: the problem, the solution, traction, the team, and a deck link. */
const { state } = useSession();
const { show } = useToast();
const me = computed(() => state.username ?? "");

const empty = (): PitchDetails => JSON.parse(JSON.stringify(pitchDetailsOf(EMPTY_INTRODUCTION))) as PitchDetails;
const form = reactive<PitchDetails>(empty());
const loaded = computed(() => introductionOf(me.value));
const saved = computed(() => (loaded.value?.ok && loaded.value.data ? pitchDetailsOf(loaded.value.data) : empty()));
const saving = ref(false);
const error = ref<string | null>(null);

watch(me, (user) => void loadIntroduction(user), { immediate: true });
watch(saved, (details) => Object.assign(form, JSON.parse(JSON.stringify(details))), { immediate: true });

const changed = computed(() => JSON.stringify(form) !== JSON.stringify(saved.value));

const ANSWERS = [
  { key: "problem", label: "The problem", placeholder: "Who has it, and why it hurts today." },
  { key: "solution", label: "Your solution", placeholder: "What you're building, and why it works better." },
  { key: "traction", label: "Traction so far", placeholder: "Users, pilots, a prototype, a grant, a waitlist…" },
] as const;

/** Mirrors the server's rules, so a mistake is explained before saving. */
function problem(): string | null {
  if (form.rolesOpen.length > MAX_ROLES_OPEN) return `List at most ${MAX_ROLES_OPEN} open roles.`;
  if (form.rolesOpen.some((role) => role.length > MAX_ROLE_LENGTH)) return `Keep each role under ${MAX_ROLE_LENGTH} characters.`;
  const link = form.deckLink.trim();
  if (link && !/^https:\/\/\S+$/.test(link)) return "The deck link must start with https://.";
  return null;
}

async function save() {
  if (!loaded.value?.ok || saving.value) return;
  error.value = problem();
  if (error.value) return;
  saving.value = true;
  const teamSize = Number.isFinite(form.teamSize) ? Math.max(0, Math.min(MAX_TEAM_SIZE, Math.round(form.teamSize))) : 0;
  const result = await savePitchDetails(me.value, { ...form, teamSize, deckLink: form.deckLink.trim() });
  saving.value = false;
  if (result.ok) show("Pitch details saved.");
  else error.value = result.message;
}
</script>

<template>
  <p v-if="!loaded" class="hint" role="status">Loading your pitch details…</p>
  <div v-else-if="!loaded.ok" class="stack tight">
    <p class="alert" role="alert">{{ loaded.message }}</p>
    <button type="button" class="btn quiet small" @click="loadIntroduction(me, true)">Try again</button>
  </div>
  <form v-else @submit.prevent="save">
    <fieldset class="stack" :disabled="saving" aria-label="Pitch details">
      <div v-for="answer in ANSWERS" :key="answer.key" class="field">
        <label :for="`pitch-${answer.key}`">{{ answer.label }}</label>
        <textarea
          :id="`pitch-${answer.key}`"
          v-model="form[answer.key]"
          :maxlength="MAX_PITCH_ANSWER"
          rows="2"
          :placeholder="answer.placeholder"
        ></textarea>
        <span class="char-count">{{ form[answer.key].length }}/{{ MAX_PITCH_ANSWER }}</span>
      </div>

      <div class="grid">
        <div class="field">
          <label for="pitch-team-size">Team size so far</label>
          <input id="pitch-team-size" v-model.number="form.teamSize" type="number" min="0" :max="MAX_TEAM_SIZE" step="1" />
          <span class="hint">Including you. 0 leaves it out.</span>
        </div>
        <div class="field">
          <label for="pitch-deck">Deck link</label>
          <input id="pitch-deck" v-model="form.deckLink" type="url" placeholder="https://docs.google.com/presentation/…" />
          <span class="hint">Google Slides, Canva, Pitch, a PDF link… anything that starts with https://.</span>
        </div>
      </div>

      <TagInput
        id="pitch-roles"
        v-model="form.rolesOpen"
        label="Open roles"
        placeholder="e.g. Technical cofounder, press Enter"
        :hint="`Up to ${MAX_ROLES_OPEN}, each under ${MAX_ROLE_LENGTH} characters.`"
      />

      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <div class="row">
        <button class="btn" type="submit" :disabled="!changed" :aria-busy="saving">{{ saving ? "Saving…" : "Save pitch details" }}</button>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
fieldset {
  min-inline-size: 0;
  border: none;
  padding: 0;
  margin: 0;
}
.tight {
  gap: var(--space-1);
}
.grid {
  display: grid;
  gap: var(--space-3);
  grid-template-columns: minmax(min(140px, 100%), 1fr) minmax(min(220px, 100%), 2fr);
}
.hint {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.char-count {
  align-self: flex-end;
  font-size: 12px;
  color: var(--muted);
}
@media (max-width: 560px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
