<script setup lang="ts">
import { computed } from "vue";
import { figureParts, tintOf } from "../../../src/concepts/portraits.ts";

/**
 * A portrait figure: a professional headshot (blazer, white collar, eyes, a small mouth) with a
 * hairstyle and optional glasses. The face is a palette color, never a skin tone. It fills its box.
 */
const props = defineProps<{ figure: string; color: string }>();

const INK = "#1d2440";

const parts = computed(() => figureParts(props.figure) ?? { hairstyle: "short", glasses: false });

/** White features on dark faces, ink features on light ones. */
const features = computed(() => {
  const hex = props.color.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.45 ? "#ffffff" : INK;
});

const CURLS = [
  [20, 16],
  [25, 12.5],
  [31, 12.5],
  [36, 16],
  [18, 21],
  [38, 21],
  [28, 11],
] as const;
</script>

<template>
  <svg class="figure" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
    <rect width="56" height="56" :fill="tintOf(color)" />
    <!-- Blazer and collar -->
    <path d="M8 56 C8 42 18 37 28 37 C38 37 48 42 48 56Z" :fill="INK" />
    <path d="M22 38 L28 47 L34 38Z" fill="#fff" />
    <!-- Hair behind the head -->
    <path
      v-if="parts.hairstyle === 'long'"
      d="M17 25 C15 10 41 10 39 25 L40 40 L35 38 L36 23 C31 19 25 19 20 23 L21 38 L16 40Z"
      :fill="INK"
    />
    <path
      v-if="parts.hairstyle === 'ponytail'"
      d="M36 17 C46 19 47 33 41 38 C42 31 41 25 37 22Z"
      :fill="INK"
    />
    <circle v-if="parts.hairstyle === 'bun'" cx="28" cy="10" r="5" :fill="INK" />
    <!-- Head -->
    <circle cx="28" cy="25" r="10" :fill="color" />
    <!-- Hair over the head -->
    <path
      v-if="['short', 'bun', 'ponytail'].includes(parts.hairstyle)"
      d="M18 24 C17 12 39 12 38 24 C35 18 21 18 18 24Z"
      :fill="INK"
    />
    <path
      v-else-if="parts.hairstyle === 'side-part'"
      d="M18 25 C16 11 40 11 38 25 C37 20 34 17 27 17.5 C23 19 20 21 18 25Z"
      :fill="INK"
    />
    <path
      v-else-if="parts.hairstyle === 'long'"
      d="M18 23 C18 13 38 13 38 23 C34 18 22 18 18 23Z"
      :fill="INK"
    />
    <g v-else-if="parts.hairstyle === 'curly'" :fill="INK">
      <circle v-for="[x, y] in CURLS" :key="`${x}-${y}`" :cx="x" :cy="y" r="4.3" />
    </g>
    <g v-else-if="parts.hairstyle === 'headwrap'" :fill="INK">
      <path d="M16.5 26 C15 8 41 8 39.5 26 C38 19 18 19 16.5 26Z" />
      <circle cx="37" cy="13" r="3.5" />
    </g>
    <!-- Face -->
    <circle cx="24.5" cy="25.5" r="1.4" :fill="features" />
    <circle cx="31.5" cy="25.5" r="1.4" :fill="features" />
    <path d="M25.5 30 Q28 31.8 30.5 30" :stroke="features" stroke-width="1.2" fill="none" stroke-linecap="round" />
    <g v-if="parts.glasses" :stroke="features" stroke-width="1.2" fill="none">
      <circle cx="24.5" cy="25.5" r="3.2" />
      <circle cx="31.5" cy="25.5" r="3.2" />
      <path d="M27.7 25.5 L28.3 25.5" />
    </g>
  </svg>
</template>

<style scoped>
.figure {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
