<script setup lang="ts">
/**
 * A hand-cut sticker: a flat shape in one palette color with a black outline. It springs in
 * after `delay`, floats gently, and wobbles on hover. Purely decorative.
 */
export type StickerKind = "bulb" | "star" | "heart" | "check" | "bolt" | "rocket";
export type StickerTone = "sun" | "flame" | "lavender" | "sky" | "cobalt";

withDefaults(
  defineProps<{ kind: StickerKind; tone?: StickerTone; size?: number; rotate?: number; delay?: number }>(),
  { tone: "sun", size: 56, rotate: 0, delay: 0 },
);

const FILL: Record<StickerTone, string> = {
  sun: "var(--spark-sun)",
  flame: "var(--spark-flame)",
  lavender: "var(--spark-lavender)",
  sky: "var(--spark-sky)",
  cobalt: "#6f8ff0",
};
</script>

<template>
  <span
    class="sticker"
    aria-hidden="true"
    :style="{ width: `${size}px`, height: `${size}px`, '--r': `${rotate}deg`, '--d': `${delay}s`, '--fill': FILL[tone] }"
  >
    <svg viewBox="0 0 64 64">
      <template v-if="kind === 'bulb'">
        <path class="f" d="M32 6c-11 0-19 8-19 18 0 7 4 11 7 15 2 2 3 4 3 7h18c0-3 1-5 3-7 3-4 7-8 7-15 0-10-8-18-19-18z" />
        <rect class="f" x="23" y="47" width="18" height="10" rx="4" />
        <path class="l" d="M26 29l6 6 6-6M32 35v11" />
      </template>
      <path v-else-if="kind === 'star'" class="f" d="M32 5l7.6 16.4 17.9 2.2-13.2 12.3 3.4 17.7L32 45l-15.7 8.6 3.4-17.7L6.5 23.6l17.9-2.2z" />
      <path v-else-if="kind === 'heart'" class="f" d="M32 56S7 41 7 23c0-8 6-14 13.5-14C26 9 30 12 32 16c2-4 6-7 11.5-7C51 9 57 15 57 23c0 18-25 33-25 33z" />
      <template v-else-if="kind === 'check'">
        <circle class="f" cx="32" cy="32" r="26" />
        <path class="l thick" d="M20 33l8 8 16-17" />
      </template>
      <path v-else-if="kind === 'bolt'" class="f" d="M37 4 12 36h16l-5 24 27-35H34z" />
      <template v-else>
        <path class="f" d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" />
        <circle class="f white" cx="32" cy="22" r="5" />
        <path class="f" d="M20 30 10 42l10 2zM44 30l10 12-10 2z" />
        <path class="f sun" d="M25 44h14l-3 12h-8z" />
      </template>
    </svg>
  </span>
</template>

<style scoped>
.sticker {
  position: absolute;
  z-index: 2;
  rotate: var(--r);
  scale: 1;
  pointer-events: auto;
  transition:
    scale 0.35s var(--ease-spring),
    rotate 0.35s var(--ease-spring);
  animation:
    stick-in 0.75s var(--ease-spring) backwards,
    float 5.5s ease-in-out infinite;
  animation-delay: var(--d), calc(var(--d) + 0.75s);
}
.sticker:hover {
  scale: 1.15;
  rotate: calc(var(--r) + 10deg);
}
svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.f {
  fill: var(--fill);
  stroke: var(--ink);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.f.white {
  fill: #fff;
}
.f.sun {
  fill: var(--spark-sun);
}
.l {
  fill: none;
  stroke: var(--ink);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.l.thick {
  stroke-width: 5;
}
@keyframes stick-in {
  from {
    scale: 0;
    rotate: calc(var(--r) - 45deg);
    opacity: 0;
  }
  60% {
    opacity: 1;
  }
}
@keyframes float {
  50% {
    translate: 0 -7px;
  }
}
</style>
