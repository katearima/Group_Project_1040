<script setup lang="ts">
import { computed } from "vue";
import { defaultPortrait } from "../../../src/concepts/portraits.ts";
import { photoOf, portraitOf } from "../state/portraits.ts";
import Figure from "./Figure.vue";

const props = withDefaults(defineProps<{ username: string; size?: number }>(), { size: 40 });

/** An uploaded profile photo wins; then the chosen figure (Portraying); then a default figure from the username. */
const photo = computed(() => photoOf(props.username));
const look = computed(() => portraitOf(props.username) ?? defaultPortrait(props.username));
</script>

<template>
  <span class="avatar" aria-hidden="true" :style="{ width: `${size}px`, height: `${size}px` }">
    <img v-if="photo" :src="photo" alt="" class="photo" draggable="false" />
    <Figure v-else :figure="look.figure" :color="look.color" />
  </span>
</template>

<style scoped>
.avatar {
  position: relative;
  display: inline-block;
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  line-height: 0;
  background: var(--band);
}
.photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* A faint ring, drawn over the picture, keeps pale tints and light photos visible on paper surfaces. */
.avatar::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
  pointer-events: none;
}
</style>
