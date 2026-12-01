<script setup lang="ts">
/** A puffy ribbon that draws itself in and then bobs slowly. Decorative; sits behind content. */
const PATH = "M-30 172 C 100 92, 220 202, 330 142 S 520 78, 680 132";
</script>

<template>
  <svg class="ribbon" viewBox="0 0 640 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <g>
      <path class="shade" pathLength="1" :d="PATH" />
      <path class="tube" pathLength="1" :d="PATH" />
      <path class="shine" pathLength="1" :d="PATH" />
    </g>
  </svg>
</template>

<style scoped>
.ribbon {
  position: absolute;
  z-index: 0;
  width: 112%;
  left: -6%;
  height: auto;
  aspect-ratio: 640 / 200;
  overflow: visible;
  pointer-events: none;
}
g {
  animation: bob 7s ease-in-out infinite;
}
path {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
  animation: draw 1.8s cubic-bezier(0.6, 0.05, 0.25, 1) both 0.25s;
}
.shade {
  stroke: rgba(0, 0, 0, 0.13);
  stroke-width: 46;
  transform: translate(3px, 7px);
}
.tube {
  stroke: var(--spark-ribbon);
  stroke-width: 46;
}
.shine {
  stroke: rgba(255, 255, 255, 0.42);
  stroke-width: 7;
  transform: translate(-5px, -11px);
  animation-delay: 0.45s;
}
@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
}
@keyframes bob {
  50% {
    transform: translateY(-9px);
  }
}
</style>
