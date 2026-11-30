<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  PORTRAIT_COLORS,
  PORTRAITS,
  SKIN_TONES,
  formFor,
  withTone,
  type Portrait,
  type PortraitGender,
} from "../../../src/concepts/portraits.ts";
import { useSession } from "../state/session.ts";
import { portraitOf, savePortrait } from "../state/portraits.ts";
import { useToast } from "../state/toast.ts";

const { state } = useSession();
const { show } = useToast();

const GENDERS: { value: PortraitGender; label: string }[] = [
  { value: "person", label: "Person" },
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
];
/** Swatches for the skin-tone buttons: the default yellow, then the five Fitzpatrick tones. */
const TONE_SWATCHES = ["#ffcc4d", "#f7dece", "#f3d2a2", "#d5ab88", "#af7e57", "#7c533e"];
const TONE_NAMES = ["Default", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"];

const gender = ref<PortraitGender>("person");
const tone = ref(0);
const chosen = ref<Portrait>(PORTRAITS[0]!);
const color = ref(PORTRAIT_COLORS[0]!);
const saving = ref(false);
const error = ref<string | null>(null);

function emojiFor(portrait: Portrait): string {
  const form = formFor(portrait, gender.value);
  return portrait.tones ? withTone(form, SKIN_TONES[tone.value]!) : form;
}

const preview = computed(() => emojiFor(chosen.value));
const current = computed(() => (state.username ? portraitOf(state.username) : null));
const unchanged = computed(() => current.value?.emoji === preview.value && current.value?.color === color.value);

/** Opens the picker on the person's saved portrait, once it has loaded. */
function startFrom(saved: { emoji: string; color: string } | null) {
  if (!saved) return;
  color.value = saved.color;
  for (const portrait of PORTRAITS) {
    for (const [form, formGender] of Object.entries(portrait.forms).map(([g, f]) => [f, g as PortraitGender] as const)) {
      for (let index = 0; index < SKIN_TONES.length; index++) {
        if ((portrait.tones ? withTone(form, SKIN_TONES[index]!) : form) === saved.emoji) {
          chosen.value = portrait;
          gender.value = formGender;
          tone.value = portrait.tones ? index : tone.value;
          return;
        }
      }
    }
  }
}
watch(current, (saved, before) => before === undefined || before === null ? startFrom(saved) : undefined, { immediate: true });

async function save() {
  if (!state.username) return;
  error.value = null;
  saving.value = true;
  const result = await savePortrait(state.username, { emoji: preview.value, color: color.value });
  saving.value = false;
  if (result.ok) show("Avatar saved.");
  else error.value = result.message;
}
</script>

<template>
  <div class="stack">
    <div class="row wrap top">
      <span class="preview" :style="{ background: color }" aria-hidden="true">{{ preview }}</span>
      <div class="stack controls">
        <div class="row wrap" role="group" aria-label="Gender">
          <button
            v-for="option in GENDERS"
            :key="option.value"
            type="button"
            class="chip-toggle"
            :class="{ on: gender === option.value }"
            :aria-pressed="gender === option.value"
            @click="gender = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <div class="row wrap" role="group" aria-label="Skin tone">
          <button
            v-for="(swatch, index) in TONE_SWATCHES"
            :key="swatch"
            type="button"
            class="dot"
            :class="{ on: tone === index }"
            :style="{ background: swatch }"
            :aria-label="`${TONE_NAMES[index]} skin tone`"
            :aria-pressed="tone === index"
            @click="tone = index"
          ></button>
        </div>
        <div class="row wrap" role="group" aria-label="Circle color">
          <button
            v-for="option in PORTRAIT_COLORS"
            :key="option"
            type="button"
            class="dot"
            :class="{ on: color === option }"
            :style="{ background: option }"
            :aria-label="`Circle color ${option}`"
            :aria-pressed="color === option"
            @click="color = option"
          ></button>
        </div>
      </div>
    </div>

    <div class="grid" role="group" aria-label="Emoji">
      <button
        v-for="portrait in PORTRAITS"
        :key="portrait.id"
        type="button"
        class="cell"
        :class="{ on: chosen.id === portrait.id }"
        :title="portrait.label"
        :aria-label="portrait.label"
        :aria-pressed="chosen.id === portrait.id"
        @click="chosen = portrait"
      >
        {{ emojiFor(portrait) }}
      </button>
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div class="row">
      <button class="btn" type="button" :disabled="saving || unchanged" @click="save">
        {{ saving ? "Saving…" : unchanged ? "Saved" : "Save avatar" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.top {
  align-items: center;
  gap: var(--space-4);
}
.preview {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 52px;
  line-height: 1;
  flex: none;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06);
}
.controls {
  gap: var(--space-2);
}
.chip-toggle {
  border: 1.5px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 999px;
  padding: 4px 12px;
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
}
.chip-toggle.on {
  border-color: var(--color-accent);
  background: #eef1fc;
  color: var(--color-accent);
  font-weight: 600;
}
.dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid transparent;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  cursor: pointer;
  padding: 0;
}
.dot.on {
  border-color: var(--color-text);
  outline: 2px solid var(--color-surface);
  outline-offset: -4px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: var(--space-1);
  max-height: 260px;
  overflow-y: auto;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}
.cell {
  height: 44px;
  font-size: 28px;
  line-height: 1;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: none;
  cursor: pointer;
}
.cell:hover {
  background: #f3f0e6;
}
.cell.on {
  border-color: var(--color-accent);
  background: #eef1fc;
}
</style>
