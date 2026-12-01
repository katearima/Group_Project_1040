<script setup lang="ts">
import Avatar from "./Avatar.vue";

/** A small overlapping cluster of orbs for empty states. */
withDefaults(defineProps<{ names?: string[] }>(), { names: () => ["ada", "bo", "cy"] });
</script>

<template>
  <span class="cluster" aria-hidden="true">
    <span v-for="name in names" :key="name" class="slot"><Avatar :username="name" :size="44" /></span>
  </span>
</template>

<style scoped>
.cluster {
  display: inline-flex;
}
.slot {
  line-height: 0;
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--band);
}
.slot + .slot {
  margin-left: -12px;
}
</style>
