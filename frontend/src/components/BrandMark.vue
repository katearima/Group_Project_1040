<script setup lang="ts">
import markUrl from "../assets/brand-mark.svg";

withDefaults(defineProps<{ size?: number }>(), { size: 32 });
</script>

<template>
  <img class="mark" :src="markUrl" :width="size" :height="size" alt="" />
</template>

<style scoped>
.mark {
  display: block;
  flex: none;
}
</style>
