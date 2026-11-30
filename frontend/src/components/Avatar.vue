<script setup lang="ts">
import { computed } from "vue";
import { portraitOf } from "../state/portraits.ts";

const props = withDefaults(defineProps<{ username: string; size?: number }>(), { size: 44 });

/** What someone who has not chosen a portrait yet looks like: a silhouette on white. */
const DEFAULT = { emoji: "\u{1F464}", color: "#ffffff" };

const portrait = computed(() => portraitOf(props.username) ?? DEFAULT);
</script>

<template>
  <span
    class="avatar"
    aria-hidden="true"
    :style="{ background: portrait.color, width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.58}px` }"
    >{{ portrait.emoji }}</span
  >
</template>

<style scoped>
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  flex: none;
  line-height: 1;
  overflow: hidden;
  /* A faint ring keeps pale and white circles visible on white cards. */
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
}
</style>
