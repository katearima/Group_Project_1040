<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { Plus, X } from "lucide-vue-next";
import {
  COMMITMENTS,
  COMPENSATIONS,
  FAVORITES,
  MAX_ANSWER_LENGTH,
  MAX_FAVORITE_LENGTH,
  MAX_FAVORITES,
  MAX_PROMPTS,
  PROMPTS,
  STAGES,
  START_TIMES,
  WORK_MODES,
} from "../../../src/concepts/prompts.ts";
import { favoriteExample, favoriteIcon } from "../state/favorites.ts";
import { EMPTY_INTRODUCTION, type Introduction, copyIntroduction, introductionOf, loadIntroduction, saveIntroduction } from "../state/extras.ts";
import { useSession } from "../state/session.ts";
import { useToast } from "../state/toast.ts";
import TagInput from "./TagInput.vue";

const { state } = useSession();
const { show } = useToast();
const me = computed(() => state.username ?? "");

const form = reactive<Introduction>(copyIntroduction(EMPTY_INTRODUCTION));
const loaded = computed(() => introductionOf(me.value));
const saving = ref(false);
const error = ref<string | null>(null);

/** Common pronouns, plus "custom" for anything else typed in. */
const PRONOUNS = ["she/her", "he/him", "they/them", "she/they", "he/they", "any pronouns"];
const customPronouns = ref(false);
const pronounChoice = computed({
  get: () => (customPronouns.value ? "custom" : PRONOUNS.includes(form.pronouns) || !form.pronouns ? form.pronouns : "custom"),
  set: (choice: string) => {
    customPronouns.value = choice === "custom";
    if (choice !== "custom") form.pronouns = choice;
    else if (PRONOUNS.includes(form.pronouns)) form.pronouns = "";
  },
});

watch(me, (user) => void loadIntroduction(user), { immediate: true });
watch(loaded, (result) => {
  if (result?.ok) Object.assign(form, copyIntroduction(result.data ?? EMPTY_INTRODUCTION));
  customPronouns.value = false;
}, { immediate: true });

const unusedPrompts = (current: string) =>
  PROMPTS.filter((prompt) => prompt.id === current || !form.prompts.some((each) => each.prompt === prompt.id));

function addPrompt() {
  const next = unusedPrompts("")[0];
  if (next && form.prompts.length < MAX_PROMPTS) form.prompts.push({ prompt: next.id, answer: "" });
}

const unusedFavorites = (current: string) =>
  FAVORITES.filter((favorite) => favorite.id === current || !form.favorites.some((each) => each.favorite === favorite.id));

function addFavorite() {
  const next = unusedFavorites("")[0];
  if (next && form.favorites.length < MAX_FAVORITES) form.favorites.push({ favorite: next.id, answer: "" });
}

async function save() {
  if (!loaded.value?.ok || saving.value) return;
  error.value = null;
  saving.value = true;
  // Prompts left blank are dropped rather than refused.
  const intro = copyIntroduction(form);
  intro.prompts = intro.prompts.filter((each) => each.answer.trim());
  intro.favorites = intro.favorites.filter((each) => each.answer.trim());
  const result = await saveIntroduction(me.value, intro);
  saving.value = false;
  if (result.ok) {
    show("About you saved.");
  } else error.value = result.message;
}
</script>

<template>
  <p v-if="!loaded" class="hint" role="status">Loading your introduction…</p>
  <div v-else-if="!loaded.ok" class="stack tight">
    <p class="alert" role="alert">{{ loaded.message }}</p>
    <button type="button" class="btn quiet small" @click="loadIntroduction(me, true)">Try again</button>
  </div>
  <form v-else @submit.prevent="save">
    <fieldset class="stack" :disabled="saving" aria-label="About you">
      <div class="grid two">
        <div class="field">
          <label for="about-pronouns">Pronouns</label>
          <select id="about-pronouns" v-model="pronounChoice">
            <option value="">Not stated</option>
            <option v-for="each in PRONOUNS" :key="each" :value="each">{{ each }}</option>
            <option value="custom">Something else…</option>
          </select>
          <input
            v-if="pronounChoice === 'custom'"
            v-model="form.pronouns"
            aria-label="Your pronouns"
            maxlength="30"
            placeholder="e.g. xe/xem"
          />
        </div>
        <TagInput id="about-languages" v-model="form.languages" label="Languages" placeholder="Type a language, press Enter" />
      </div>

      <fieldset class="stack tight">
        <legend class="label">What you're looking for</legend>
        <div class="grid three">
          <div class="field">
            <label for="about-commitment">Commitment</label>
            <select id="about-commitment" v-model="form.commitment">
              <option v-for="(label, value) in COMMITMENTS" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label for="about-start">Can start</label>
            <select id="about-start" v-model="form.start">
              <option v-for="(label, value) in START_TIMES" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label for="about-stage">Startup stage</label>
            <select id="about-stage" v-model="form.stage">
              <option v-for="(label, value) in STAGES" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label for="about-work-mode">Work mode</label>
            <select id="about-work-mode" v-model="form.workMode">
              <option v-for="(label, value) in WORK_MODES" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label for="about-compensation">Compensation</label>
            <select id="about-compensation" v-model="form.compensation">
              <option v-for="(label, value) in COMPENSATIONS" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset class="stack tight">
        <legend class="label">Prompts</legend>
        <p class="hint">Answer up to {{ MAX_PROMPTS }}. They help people start a conversation.</p>
        <div v-for="(entry, index) in form.prompts" :key="index" class="prompt">
          <div class="row">
            <select v-model="entry.prompt" :aria-label="`Prompt ${index + 1}`" class="grow">
              <option v-for="prompt in unusedPrompts(entry.prompt)" :key="prompt.id" :value="prompt.id">{{ prompt.label }}</option>
            </select>
            <button type="button" class="icon" :aria-label="`Remove prompt ${index + 1}`" @click="form.prompts.splice(index, 1)">
              <X :size="16" />
            </button>
          </div>
          <textarea v-model="entry.answer" :maxlength="MAX_ANSWER_LENGTH" rows="2" :aria-label="`Answer ${index + 1}`"></textarea>
          <span class="char-count">{{ entry.answer.length }}/{{ MAX_ANSWER_LENGTH }}</span>
        </div>
        <button v-if="form.prompts.length < MAX_PROMPTS" type="button" class="btn quiet small add" @click="addPrompt">
          <Plus :size="14" /> Add a prompt
        </button>
      </fieldset>

      <fieldset class="stack tight">
        <legend class="label">Favorites</legend>
        <p class="hint">Pick up to {{ MAX_FAVORITES }} and name your favorite. Just for getting to know you: they never affect matching.</p>
        <div v-for="(entry, index) in form.favorites" :key="index" class="favorite">
          <span class="favorite-icon" aria-hidden="true"><component :is="favoriteIcon(entry.favorite)" :size="16" /></span>
          <select v-model="entry.favorite" :aria-label="`Favorite ${index + 1}: what kind`" class="favorite-kind">
            <option v-for="favorite in unusedFavorites(entry.favorite)" :key="favorite.id" :value="favorite.id">{{ favorite.label }}</option>
          </select>
          <input
            v-model="entry.answer"
            class="grow"
            :maxlength="MAX_FAVORITE_LENGTH"
            :aria-label="`Favorite ${index + 1}: your answer`"
            :placeholder="favoriteExample(entry.favorite)"
          />
          <button type="button" class="icon" :aria-label="`Remove favorite ${index + 1}`" @click="form.favorites.splice(index, 1)">
            <X :size="16" />
          </button>
        </div>
        <button v-if="form.favorites.length < MAX_FAVORITES" type="button" class="btn quiet small add" @click="addFavorite">
          <Plus :size="14" /> Add a favorite
        </button>
      </fieldset>

      <fieldset class="stack tight">
        <legend class="label">Links</legend>
        <div class="grid three">
          <div class="field">
            <label for="about-linkedin">LinkedIn</label>
            <input id="about-linkedin" v-model="form.linkedin" type="url" placeholder="https://www.linkedin.com/in/…" />
          </div>
          <div class="field">
            <label for="about-github">GitHub</label>
            <input id="about-github" v-model="form.github" type="url" placeholder="https://github.com/…" />
          </div>
          <div class="field">
            <label for="about-website">Website</label>
            <input id="about-website" v-model="form.website" type="url" placeholder="https://…" />
          </div>
        </div>
      </fieldset>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <div class="row">
        <button class="btn" type="submit" :aria-busy="saving">{{ saving ? "Saving…" : "Save about you" }}</button>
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
}
.two {
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
}
.three {
  grid-template-columns: repeat(auto-fit, minmax(min(160px, 100%), 1fr));
}
.hint {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.prompt {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: var(--space-2);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
}
.grow {
  flex: 1;
  min-width: 0;
}
.favorite {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.favorite-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--band);
  color: var(--ink);
}
.favorite-kind {
  flex: 0 0 170px;
}
@media (max-width: 560px) {
  .favorite {
    flex-wrap: wrap;
  }
  .favorite-kind {
    flex: 1 1 140px;
  }
}
.icon {
  display: grid;
  place-items: center;
  width: 32px;
  border: none;
  background: none;
  cursor: pointer;
}
.char-count {
  align-self: flex-end;
  font-size: 12px;
  color: var(--muted);
}
.add {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
