<script setup lang="ts">
import { computed } from "vue";
import { orb } from "../state/identity.ts";

const props = withDefaults(defineProps<{ username: string; size?: number; drift?: boolean }>(), {
  size: 40,
  drift: false,
});

const look = computed(() => orb(props.username));
</script>

<template>
  <span
    class="avatar"
    :class="{ drift }"
    aria-hidden="true"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.4)}px`, background: look.background }"
  >
    <span class="initial">{{ look.initial }}</span>
  </span>
</template>

<style scoped>
.avatar {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  color: #fff;
  font-weight: 600;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
  overflow: hidden;
  line-height: 1;
}
/* A slow turn of the blend, used on the one person in focus. */
.drift {
  animation: drift 18s linear infinite;
}
.drift .initial {
  display: inline-block;
  animation: drift 18s linear infinite reverse;
}
@keyframes drift {
  to {
    transform: rotate(360deg);
  }
}
</style>
