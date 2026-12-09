<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  HAIRSTYLES,
  PORTRAIT_PALETTE,
  defaultPortrait,
  figureId,
  figureParts,
} from "../../../src/concepts/portraits.ts";
import { useSession } from "../state/session.ts";
import { portraitOf, savePortrait, type PortraitChoice } from "../state/portraits.ts";
import { useToast } from "../state/toast.ts";
import Figure from "./Figure.vue";

const { state } = useSession();
const { show } = useToast();

const hairstyle = ref(HAIRSTYLES[0]!.id);
const glasses = ref(false);
const color = ref(PORTRAIT_PALETTE[0]!.color);
const saving = ref(false);
const error = ref<string | null>(null);

const figure = computed(() => figureId(hairstyle.value, glasses.value));
const current = computed(() => (state.username ? portraitOf(state.username) : null));
const unchanged = computed(() => current.value?.figure === figure.value && current.value?.color === color.value);

/** Opens the picker on a portrait: the saved one, or the default figure the person has now. */
function startFrom(choice: PortraitChoice) {
  const parts = figureParts(choice.figure);
  if (!parts) return;
  hairstyle.value = parts.hairstyle;
  glasses.value = parts.glasses;
  color.value = choice.color;
}
if (state.username) startFrom(defaultPortrait(state.username));
watch(current, (saved, before) => (saved && !before ? startFrom(saved) : undefined), { immediate: true });

async function save() {
  if (!state.username) return;
  error.value = null;
  saving.value = true;
  const result = await savePortrait(state.username, { figure: figure.value, color: color.value });
  saving.value = false;
  if (result.ok) show("Avatar saved.");
  else error.value = result.message;
}
</script>

<template>
  <div class="stack">
    <div class="row wrap top">
      <span class="preview" aria-hidden="true"><Figure :figure="figure" :color="color" /></span>
      <div class="stack controls">
        <div class="row wrap" role="group" aria-label="Glasses">
          <button
            v-for="option in [false, true]"
            :key="String(option)"
            type="button"
            class="chip-toggle"
            :class="{ on: glasses === option }"
            :aria-pressed="glasses === option"
            @click="glasses = option"
          >
            {{ option ? "Glasses" : "No glasses" }}
          </button>
        </div>
        <div class="row wrap" role="group" aria-label="Color">
          <button
            v-for="option in PORTRAIT_PALETTE"
            :key="option.color"
            type="button"
            class="dot"
            :class="{ on: color === option.color }"
            :style="{ background: option.color }"
            :aria-label="option.label"
            :title="option.label"
            :aria-pressed="color === option.color"
            @click="color = option.color"
          ></button>
        </div>
      </div>
    </div>

    <div class="grid" role="group" aria-label="Hairstyle">
      <button
        v-for="style in HAIRSTYLES"
        :key="style.id"
        type="button"
        class="cell"
        :class="{ on: hairstyle === style.id }"
        :aria-label="style.label"
        :aria-pressed="hairstyle === style.id"
        @click="hairstyle = style.id"
      >
        <span class="thumb"><Figure :figure="figureId(style.id, glasses)" :color="color" /></span>
        <span class="label">{{ style.label }}</span>
      </button>
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <div class="row">
      <button class="btn" type="button" :disabled="saving || unchanged" :aria-busy="saving" @click="save">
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
  overflow: hidden;
  flex: none;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
}
.controls {
  gap: var(--space-2);
}
.chip-toggle {
  border: 1.5px solid var(--line-strong);
  background: var(--canvas);
  border-radius: 999px;
  padding: 4px 12px;
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
}
.chip-toggle.on {
  border-color: var(--ink);
  background: var(--tint-cobalt);
  color: var(--ink);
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
  border-color: var(--ink);
  outline: 2px solid var(--canvas);
  outline-offset: -4px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
  gap: var(--space-2);
}
.cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 4px;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: none;
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
}
.cell:hover {
  background: var(--tint-paper);
}
.cell.on {
  border-color: var(--ink);
  background: var(--tint-cobalt);
}
.thumb {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
}
</style>
