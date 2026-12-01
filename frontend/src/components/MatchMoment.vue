<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { MessageCircle } from "lucide-vue-next";
import Avatar from "./Avatar.vue";
import Sticker from "./Sticker.vue";

const props = defineProps<{ me: string; other: string; otherName?: string }>();
const emit = defineEmits<{ close: []; message: [] }>();

const dialog = ref<HTMLElement | null>(null);
const primary = ref<HTMLButtonElement | null>(null);
let returnFocus: HTMLElement | null = null;

/** Escape closes; Tab stays inside the dialog while it is open. */
function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
    return;
  }
  if (event.key !== "Tab" || !dialog.value) return;
  const items = [...dialog.value.querySelectorAll<HTMLElement>("button")];
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(async () => {
  returnFocus = document.activeElement as HTMLElement | null;
  document.addEventListener("keydown", onKey);
  await nextTick();
  primary.value?.focus();
});
onUnmounted(() => {
  document.removeEventListener("keydown", onKey);
  returnFocus?.focus?.();
});
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="emit('close')">
      <div ref="dialog" class="moment" role="dialog" aria-modal="true" aria-labelledby="match-title">
        <Sticker kind="star" tone="sun" :size="52" :rotate="-12" :delay="0.5" style="left: -22px; top: -18px" />
        <Sticker kind="rocket" tone="cobalt" :size="46" :rotate="6" :delay="0.58" style="left: 44%; top: -36px" />
        <Sticker kind="heart" tone="flame" :size="52" :rotate="14" :delay="0.66" style="right: -18px; top: 28px" />
        <Sticker kind="bolt" tone="lavender" :size="44" :rotate="8" :delay="0.74" style="left: -26px; bottom: 82px" />
        <Sticker kind="check" tone="sky" :size="52" :rotate="-8" :delay="0.82" style="right: -22px; bottom: -16px" />
        <div class="pair" aria-hidden="true">
          <span class="pulse"></span>
          <span class="a"><Avatar :username="props.me" :size="104" /></span>
          <span class="b"><Avatar :username="props.other" :size="104" /></span>
        </div>
        <h2 id="match-title">It's a match</h2>
        <p>You and <strong>{{ props.otherName ?? props.other }}</strong> both want to build together. Your conversation is open.</p>
        <div class="actions">
          <button ref="primary" class="btn large block" type="button" @click="emit('message')">
            <MessageCircle :size="18" aria-hidden="true" />
            Send a message
          </button>
          <button class="btn quiet large block" type="button" @click="emit('close')">Keep browsing</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: var(--space-8) var(--space-6);
  background: rgba(20, 18, 15, 0.35);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  animation: fade 0.3s ease both;
}
.moment {
  position: relative;
  width: min(420px, 100%);
  padding: var(--space-10) var(--space-8) var(--space-6);
  text-align: center;
  background: var(--canvas);
  border-radius: 32px;
  box-shadow: var(--shadow-float);
  animation: rise-in 0.6s var(--ease-spring) both;
}
.pair {
  position: relative;
  display: flex;
  justify-content: center;
  height: 112px;
  margin-bottom: var(--space-6);
}
.pair > span:not(.pulse) {
  line-height: 0;
  border-radius: 50%;
  box-shadow: 0 0 0 5px var(--canvas);
}
.a {
  transform: translateX(16px);
  animation: in-left 0.8s var(--ease-spring) 0.1s both;
}
.b {
  transform: translateX(-16px);
  animation: in-right 0.8s var(--ease-spring) 0.1s both;
}
.pulse {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 130px;
  height: 130px;
  margin: -65px 0 0 -65px;
  border-radius: 50%;
  border: 1.5px solid var(--ink);
  animation: ring 1.2s var(--ease-out) 0.5s both;
  pointer-events: none;
}
h2 {
  font-size: 2.875rem;
  margin-bottom: var(--space-3);
}
p {
  color: var(--muted);
  margin-bottom: var(--space-6);
}
p strong {
  color: var(--ink);
  font-weight: 600;
}
.actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@keyframes rise-in {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.92);
  }
}
@keyframes in-left {
  from {
    opacity: 0;
    transform: translateX(-90px) scale(0.8);
  }
}
@keyframes in-right {
  from {
    opacity: 0;
    transform: translateX(90px) scale(0.8);
  }
}
@keyframes ring {
  from {
    transform: scale(0.4);
    opacity: 0.9;
  }
  to {
    transform: scale(2.3);
    opacity: 0;
  }
}
</style>
