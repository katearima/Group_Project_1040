<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ArrowDown } from "lucide-vue-next";
import { type ProfileState, ROLE_LABEL } from "../state/profiles.ts";
import { percent } from "../state/format.ts";
import Avatar from "./Avatar.vue";
import Sticker from "./Sticker.vue";

/**
 * One person's profile as a scrolling column: a header that shrinks as you scroll, a
 * progress line, and sections that slide in as they come into view. Founders lead with
 * their startup pitch; builders lead with what they have built.
 */
const props = withDefaults(
  defineProps<{
    user: string;
    profile: ProfileState | undefined;
    score?: number;
    interested?: boolean;
    /** Animate the score ring and number (the card in focus). */
    live?: boolean;
    /** Show the "scroll for more" cue until the reader scrolls. */
    cue?: boolean;
  }>(),
  { score: undefined, interested: false, live: true, cue: false },
);

const scroller = ref<HTMLElement | null>(null);
const progress = ref(0);
const compact = ref(false);
const scrolled = ref(false);
/** Whether there is anything below the fold; the scroll cue only makes sense then. */
const overflows = ref(false);

const p = computed(() => (props.profile && props.profile !== "missing" ? props.profile : null));
const isFounder = computed(() => p.value?.role === "FOUNDER" || p.value?.role === "BOTH");
const firstName = computed(() => p.value?.name.trim().split(/\s+/)[0] ?? props.user);
const experience = computed(() =>
  (p.value?.experience ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean),
);

// Score ring and count-up. `animate` is false for a score change on a card already in focus.
const RING = 2 * Math.PI * 52;
const shown = ref(0);
const ringOffset = ref(RING);
function playScore(animate = true) {
  if (props.score === undefined) return;
  const target = percent(props.score);
  if (!animate || !props.live || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shown.value = target;
    ringOffset.value = RING * (1 - target / 100);
    return;
  }
  ringOffset.value = RING;
  requestAnimationFrame(() => (ringOffset.value = RING * (1 - target / 100)));
  const start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / 1000);
    shown.value = Math.round(target * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function measure() {
  const box = scroller.value;
  if (box) overflows.value = box.scrollHeight > box.clientHeight + 4;
}

// Sections below the first screen start faded and slide in as they are reached.
function markSections() {
  const box = scroller.value;
  if (!box) return;
  measure();
  for (const section of box.querySelectorAll<HTMLElement>(".sec")) {
    if (section.offsetTop > box.clientHeight - 40) section.classList.add("pre");
  }
}
function onScroll() {
  const box = scroller.value;
  if (!box) return;
  const max = box.scrollHeight - box.clientHeight;
  progress.value = max > 0 ? box.scrollTop / max : 0;
  compact.value = box.scrollTop > 28;
  scrolled.value = box.scrollTop > 16;
  const edge = box.scrollTop + box.clientHeight - 30;
  for (const section of box.querySelectorAll<HTMLElement>(".sec.pre")) {
    if (section.offsetTop < edge) section.classList.remove("pre");
  }
}

let resizeObserver: ResizeObserver | undefined;
onMounted(async () => {
  await nextTick();
  markSections();
  playScore();
  if (scroller.value) {
    resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(scroller.value);
  }
});
onUnmounted(() => resizeObserver?.disconnect());
watch(
  () => p.value,
  async () => {
    await nextTick();
    markSections();
  },
);
watch(
  () => props.live,
  (live) => live && playScore(),
);
// A refreshed feed can change the score of the person on screen: show the new value.
watch(
  () => props.score,
  (now, before) => now !== before && playScore(false),
);

defineExpose({ scroller });
</script>

<template>
  <div class="person" :class="{ compact, scrolled }">
    <span class="progress" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true"></span>
    <div ref="scroller" class="scroll" @scroll.passive="onScroll">
      <header class="head">
        <div class="orb">
          <svg v-if="score !== undefined" viewBox="0 0 112 112" aria-hidden="true">
            <circle class="track" cx="56" cy="56" r="52" />
            <circle class="value" cx="56" cy="56" r="52" :stroke-dasharray="RING" :stroke-dashoffset="ringOffset" />
          </svg>
          <Avatar :username="user" :size="92" :drift="live" class="orb-avatar" />
        </div>
        <div class="who">
          <div v-if="p" class="chips">
            <span class="chip outline">{{ ROLE_LABEL[p.role] }}</span>
            <span v-if="interested" class="chip dot">Interested in you</span>
          </div>
          <h2 class="name">{{ p?.name ?? user }}</h2>
          <p class="meta">
            <template v-if="p">{{ user }}, {{ p.university }} {{ p.graduationYear }}<template v-if="p.location.trim()"> · {{ p.location }}</template></template>
            <template v-else>{{ user }}</template>
          </p>
        </div>
        <div v-if="score !== undefined" class="fit">
          <span class="num">{{ shown }}<small>%</small></span>
          <span class="mono fit-label">fit</span>
        </div>
      </header>

      <div v-if="profile === undefined" class="body" aria-busy="true">
        <div class="skeleton" style="height: 150px; border-radius: 18px"></div>
        <div class="skeleton" style="height: 14px; width: 30%"></div>
        <div class="skeleton" style="height: 28px; width: 70%"></div>
      </div>

      <div v-else-if="profile === 'missing'" class="body">
        <p class="unavailable">{{ user }} hasn't published a profile, so there is nothing more to show yet.</p>
      </div>

      <div v-else-if="p" class="body">
        <section v-if="isFounder && p.startupPitch" class="sec">
          <h3 class="label">Startup pitch</h3>
          <div class="pitch">
            <Sticker kind="bulb" tone="sun" :size="44" :rotate="12" :delay="0.3" class="pitch-sticker" />
            <blockquote>{{ p.startupPitch }}</blockquote>
          </div>
        </section>

        <section class="sec">
          <h3 class="label">{{ isFounder ? "Background" : "What they've built" }}</h3>
          <ul v-if="experience.length > 1" class="built">
            <li v-for="(line, index) in experience" :key="index">{{ line }}</li>
          </ul>
          <p v-else-if="experience.length === 1" class="prose">{{ experience[0] }}</p>
          <p v-else class="muted">{{ firstName }} hasn't added this yet.</p>
        </section>

        <section class="sec">
          <h3 class="label">Skills</h3>
          <div class="tags">
            <span v-for="skill in p.skills" :key="skill" class="tag">{{ skill }}</span>
          </div>
        </section>

        <section class="sec">
          <h3 class="label">Interests</h3>
          <div class="tags">
            <span v-for="interest in p.interests" :key="interest" class="tag deep">{{ interest }}</span>
          </div>
        </section>

        <section class="sec">
          <h3 class="label">Details</h3>
          <dl class="facts">
            <div v-if="p.major"><dt>Studies</dt><dd>{{ p.major }}</dd></div>
            <div><dt>Hours per week</dt><dd>{{ p.availability }}</dd></div>
            <div><dt>Graduates</dt><dd>{{ p.graduationYear }}</dd></div>
          </dl>
        </section>

        <p class="end mono">End of {{ firstName }}'s profile</p>
      </div>
    </div>
    <span v-if="cue && p && overflows" class="cue" aria-hidden="true">
      <ArrowDown :size="14" />
      Scroll for more
    </span>
  </div>
</template>

<style scoped>
.person {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.progress {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 4;
  width: 100%;
  height: 2px;
  background: var(--ink);
  transform-origin: left;
  pointer-events: none;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.head {
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 24px 24px 18px;
  background: var(--canvas);
  border-bottom: 1px solid transparent;
  transition:
    padding 0.35s var(--ease-out),
    border-color 0.3s;
}
.compact .head {
  padding: 12px 24px;
  border-bottom-color: var(--line);
}
.orb {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 112px;
  height: 112px;
  transition:
    width 0.35s var(--ease-out),
    height 0.35s var(--ease-out);
}
.orb-avatar {
  width: 82% !important;
  height: 82% !important;
  transition: font-size 0.35s var(--ease-out);
}
.compact .orb {
  width: 52px;
  height: 52px;
}
.compact .orb-avatar {
  font-size: 18px !important;
}
.orb svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.track,
.value {
  fill: none;
  stroke-width: 3;
}
.track {
  stroke: var(--line);
}
.value {
  stroke: var(--ink);
  stroke-linecap: round;
  transition: stroke-dashoffset 1s var(--ease-out);
}
.who {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.name {
  margin: 0;
  font-size: 2.125rem;
  overflow-wrap: anywhere;
  transition: font-size 0.35s var(--ease-out);
}
.meta {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-sm);
}
.compact .chips,
.compact .meta,
.compact .fit-label {
  display: none;
}
.compact .name {
  font-size: 1.375rem;
}
.fit {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  color: var(--ink);
}
.num {
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 2.75rem;
  letter-spacing: -0.03em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition: font-size 0.35s var(--ease-out);
}
.num small {
  font-size: 1.125rem;
}
.compact .num {
  font-size: 1.625rem;
}
.fit-label {
  color: var(--muted);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 6px 24px 28px;
}
.sec {
  transition:
    opacity 0.5s var(--ease-out),
    transform 0.5s var(--ease-out);
}
.sec.pre {
  opacity: 0.25;
  transform: translateY(14px);
}
.pitch {
  position: relative;
  margin-top: 6px;
  padding: 22px 22px 22px;
  border-radius: var(--radius-md);
  background: var(--band);
}
.pitch-sticker {
  right: -8px;
  top: -22px;
}
blockquote {
  margin: 0;
  padding-right: 24px;
  font-family: var(--font-display);
  font-weight: 300;
  font-size: 1.5rem;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--ink);
  white-space: pre-line;
}
.prose {
  margin: 0;
  max-width: 62ch;
  color: var(--text);
}
.built {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.built li {
  position: relative;
  padding: 12px 14px 12px 34px;
  border-radius: var(--radius-sm);
  background: var(--band);
  color: var(--ink);
}
.built li::before {
  content: "";
  position: absolute;
  left: 14px;
  top: 19px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--spark-flame);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
  margin: 0;
}
.facts div {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--band);
}
.facts dt {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}
.facts dd {
  margin: 2px 0 0;
  color: var(--ink);
  font-weight: 500;
}
.end {
  margin: 0;
  text-align: center;
  color: var(--faint);
}
.unavailable {
  margin: 0;
  padding: var(--space-6);
  border-radius: var(--radius-md);
  background: var(--band);
  color: var(--muted);
}
.cue {
  position: absolute;
  left: 50%;
  bottom: 14px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: #fff;
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  transform: translateX(-50%);
  pointer-events: none;
  transition:
    opacity 0.25s,
    transform 0.3s var(--ease-out);
}
.cue svg {
  animation: nudge 1.4s ease-in-out infinite;
}
.scrolled .cue {
  opacity: 0;
  transform: translate(-50%, 10px);
}
@keyframes nudge {
  50% {
    transform: translateY(3px);
  }
}

@media (max-width: 560px) {
  .head {
    gap: 12px;
    padding: 16px;
  }
  .compact .head {
    padding: 10px 16px;
  }
  .orb {
    width: 76px;
    height: 76px;
  }
  .orb-avatar {
    font-size: 24px !important;
  }
  .name {
    font-size: 1.625rem;
  }
  .num {
    font-size: 2rem;
  }
  .fit-label {
    display: none;
  }
  .body {
    padding: 4px 16px 24px;
  }
}
</style>
