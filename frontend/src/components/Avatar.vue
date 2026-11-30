<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(defineProps<{ username: string; size?: number }>(), { size: 44 });

/**
 * Texture swatches in public/avatars, cropped to 160px. The planet-* ones come from Solar System Scope
 * (solarsystemscope.com/textures, CC BY 4.0, credited in AppShell); the rest from Poly Haven (CC0).
 * Each person gets one picked from their username, so it looks random but never changes.
 */
const TEXTURES = [
  "planet-venus-surface",
  "planet-venus-atmosphere",
  "planet-earth-daymap",
  "planet-moon",
  "planet-mars",
  "planet-jupiter",
  "planet-saturn",
  "planet-uranus",
  "planet-neptune",
  "planet-sun",
  "planet-ceres",
  "blue-metal-plate",
  "denim-fabric",
  "fabric-pattern-07",
];

const look = computed(() => {
  let hash = 0;
  for (const char of props.username) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const texture = TEXTURES[hash % TEXTURES.length];
  // A quarter turn picked from the rest of the hash, so two people sharing a texture still look different.
  const turn = Math.floor(hash / TEXTURES.length) % 4;
  return { image: `url(${import.meta.env.BASE_URL}avatars/${texture}.jpg)`, turn };
});
</script>

<template>
  <span
    class="avatar"
    aria-hidden="true"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      backgroundImage: look.image,
      transform: `rotate(${look.turn * 90}deg)`,
    }"
  ></span>
</template>

<style scoped>
.avatar {
  display: inline-block;
  border-radius: 50%;
  flex: none;
  background-color: var(--color-border);
  background-size: cover;
  background-position: center;
  /* A faint ring keeps pale textures such as marble visible on white cards. */
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
}
</style>
