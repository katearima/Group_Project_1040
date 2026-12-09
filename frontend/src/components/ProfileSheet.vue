<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { X } from "lucide-vue-next";
import { loadProfile, profileOf } from "../state/profiles.ts";
import PersonProfile from "./PersonProfile.vue";

/** A panel that slides in from the right with someone's full profile. Actions go in the default slot. */
const props = defineProps<{ user: string; interested?: boolean }>();
const emit = defineEmits<{ close: [] }>();

const sheet = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
const leaving = ref(false);
let returnFocus: HTMLElement | null = null;

function close() {
  if (leaving.value) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return emit("close");
  leaving.value = true;
  setTimeout(() => emit("close"), 260);
}

const FOCUSABLE = 'button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

/** Escape closes; Tab stays inside the sheet, like any modal dialog. */
function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    close();
    return;
  }
  if (event.key !== "Tab" || !sheet.value) return;
  const items = [...sheet.value.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => item.offsetParent !== null);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  const inside = sheet.value.contains(document.activeElement);
  if (event.shiftKey && (document.activeElement === first || !inside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(async () => {
  returnFocus = document.activeElement as HTMLElement | null;
  document.addEventListener("keydown", onKey);
  void loadProfile(props.user);
  await nextTick();
  closeButton.value?.focus();
});
onUnmounted(() => {
  document.removeEventListener("keydown", onKey);
  returnFocus?.focus?.();
});

defineExpose({ close });
</script>

<template>
  <Teleport to="body">
    <div class="wrap" :class="{ leaving }" @click.self="close">
      <aside ref="sheet" class="sheet" role="dialog" aria-modal="true" :aria-label="`${user}'s profile`">
        <button ref="closeButton" class="icon-btn close" type="button" aria-label="Close profile" @click="close">
          <X :size="18" aria-hidden="true" />
        </button>
        <PersonProfile :user="user" :profile="profileOf(user)" :interested="interested" :live="false" />
        <div v-if="$slots.default" class="foot"><slot /></div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.wrap {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: var(--scrim);
  animation: fade 0.25s ease both;
}
.sheet {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(480px, 100%);
  background: var(--canvas);
  box-shadow: var(--shadow-float);
  animation: slide-in 0.55s var(--ease-spring) both;
}
.leaving {
  animation: fade-out 0.26s ease both;
}
.leaving .sheet {
  animation: slide-out 0.26s ease-in both;
}
.close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 6;
}
/* Room for the close button, which sits over the top right corner of the profile. */
.sheet :deep(.mini-bar),
.sheet :deep(.kicker) {
  padding-right: 64px;
}
.sheet :deep(.sec) {
  animation: rise 0.5s var(--ease-out) both;
}
.sheet :deep(.sec:nth-child(2)) {
  animation-delay: 0.06s;
}
.sheet :deep(.sec:nth-child(3)) {
  animation-delay: 0.12s;
}
.sheet :deep(.sec:nth-child(4)) {
  animation-delay: 0.18s;
}
.foot {
  flex: none;
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: var(--space-2);
  padding: 14px 20px calc(18px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@keyframes fade-out {
  to {
    opacity: 0;
  }
}
@keyframes slide-in {
  from {
    transform: translateX(105%);
  }
}
@keyframes slide-out {
  to {
    transform: translateX(105%);
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
</style>
