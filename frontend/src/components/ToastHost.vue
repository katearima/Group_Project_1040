<script setup lang="ts">
import { CircleAlert, CircleCheck } from "lucide-vue-next";
import { useToast } from "../state/toast.ts";

const { toasts } = useToast();
</script>

<template>
  <TransitionGroup tag="div" name="toast" class="toasts" aria-live="polite">
    <p v-for="toast in toasts" :key="toast.id" class="toast" :class="toast.kind" :role="toast.kind === 'error' ? 'alert' : undefined">
      <CircleAlert v-if="toast.kind === 'error'" :size="18" aria-hidden="true" />
      <CircleCheck v-else :size="18" aria-hidden="true" />
      <span>{{ toast.text }}</span>
    </p>
  </TransitionGroup>
</template>

<style scoped>
.toasts {
  position: fixed;
  bottom: var(--space-6);
  left: 50%;
  z-index: 90;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  width: min(480px, 92vw);
  pointer-events: none;
}
@media (max-width: 720px) {
  .toasts {
    bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + var(--space-4));
  }
}
.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 11px 18px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: var(--on-ink);
  font-weight: 500;
  font-size: var(--text-sm);
  box-shadow: var(--shadow-float);
}
.toast svg {
  flex: none;
}
.toast.error {
  background: var(--danger);
}
.toast-enter-active {
  transition:
    opacity 0.4s var(--ease-out),
    transform 0.45s var(--ease-spring);
}
.toast-leave-active {
  transition:
    opacity var(--dur-exit) var(--ease-exit),
    transform var(--dur-exit) var(--ease-exit);
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(16px) scale(0.96);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
