<script setup lang="ts">
/** A strip of words that scrolls on a loop. The words repeat twice so the loop is seamless. */
defineProps<{ words: string[] }>();
</script>

<template>
  <div class="marquee" aria-hidden="true">
    <div class="track">
      <span v-for="(word, index) in [...words, ...words]" :key="index">{{ word }}</span>
    </div>
  </div>
</template>

<style scoped>
.marquee {
  display: flex;
  align-items: center;
  height: 40px;
  overflow: hidden;
  background: var(--ink);
  color: var(--canvas);
}
.track {
  display: flex;
  flex: none;
  white-space: nowrap;
  animation: marquee 32s linear infinite;
}
span {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  padding-right: 16px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
span::after {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 2px;
  rotate: 45deg;
  background: var(--spark-sun);
}
@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}
</style>
