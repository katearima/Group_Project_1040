<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ArrowDown, Check, ChevronLeft, ChevronRight, ExternalLink, Github, Globe, Linkedin, Sparkles, Users, X } from "lucide-vue-next";
import { COMMITMENTS, COMPENSATIONS, PROMPTS, STAGES, START_TIMES, WORK_MODES } from "../../../src/concepts/prompts.ts";
import { SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
import { matchReasons } from "../../../src/concepts/reasons.ts";
import { useMe } from "../state/me.ts";
import { favoriteIcon, favoriteLabel } from "../state/favorites.ts";
import { useSession } from "../state/session.ts";
import { galleryOf, introductionOf, loadGallery, loadIntroduction, loadSlides, slidesOf } from "../state/extras.ts";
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
    /** Whether this card is available to browse. */
    active?: boolean;
    /** Animate the score ring and number (the card in focus). */
    live?: boolean;
    /** Show the "scroll for more" cue until the reader scrolls. */
    cue?: boolean;
    /**
     * Lay the profile out in the page's flow, so the page itself scrolls (Discover, the profile
     * preview). Without it the profile is a fixed-height box that scrolls on its own (sheets).
     */
    flow?: boolean;
  }>(),
  { score: undefined, interested: false, active: true, live: true, cue: false, flow: false },
);

const root = ref<HTMLElement | null>(null);
const scroller = ref<HTMLElement | null>(null);
const details = ref<HTMLElement | null>(null);
const progress = ref(0);
const compact = ref(false);
const scrolled = ref(false);
/** Whether there is anything below the fold; the scroll cue only makes sense then. */
const overflows = ref(false);

const p = computed(() => (props.profile && props.profile !== "missing" ? props.profile : null));
const isFounder = computed(() => p.value?.role === "FOUNDER" || p.value?.role === "BOTH");
const firstName = computed(() => p.value?.name.trim().split(/\s+/)[0] ?? props.user);
const activeUser = computed(() => props.active && p.value ? props.user : "");
watch(activeUser, (user) => void loadIntroduction(user), { immediate: true });
// Slides lead a founder's pitch, so they load with the card rather than on approach.
const activeFounder = computed(() => (isFounder.value ? activeUser.value : ""));
watch(activeFounder, (user) => void loadSlides(user), { immediate: true });

// The gallery appears just before Details. Wait for that part of the active card to approach.
watch(
  [activeUser, details],
  ([user, section], _previous, onCleanup) => {
    if (!user || !section || galleryOf(user)?.ok) return;
    const observer = new IntersectionObserver((entries) => {
      if (activeUser.value !== user || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void loadGallery(user, true);
    }, { root: props.flow ? null : scroller.value, rootMargin: "120px 0px" });
    observer.observe(section);
    onCleanup(() => observer.disconnect());
  },
  { flush: "post" },
);
const intro = computed(() => {
  const result = introductionOf(activeUser.value);
  return result?.ok ? result.data : null;
});
const gallery = computed(() => {
  const result = galleryOf(activeUser.value);
  return result?.ok ? result.data : [];
});

// The gallery is a strip that scrolls sideways; the arrows show only when there is more that way.
const strip = ref<HTMLElement | null>(null);
const canBack = ref(false);
const canForward = ref(false);
function onStripScroll() {
  const box = strip.value;
  if (!box) return;
  canBack.value = box.scrollLeft > 4;
  canForward.value = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
}
function scrollStrip(direction: 1 | -1) {
  const box = strip.value;
  if (!box) return;
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollBy({ left: direction * box.clientWidth * 0.8, behavior: smooth ? "smooth" : "auto" });
}
watch([strip, gallery], () => onStripScroll(), { flush: "post" });

const slides = computed(() => {
  const result = slidesOf(activeFounder.value);
  return result?.ok ? result.data : [];
});
const pitchAnswers = computed(() => {
  const each = intro.value;
  if (!each) return [];
  return [
    { label: "Problem", text: each.problem },
    { label: "Solution", text: each.solution },
    { label: "Traction", text: each.traction },
  ].filter((answer) => answer.text.trim());
});
const hasPitchFacts = computed(() => !!intro.value && (intro.value.teamSize > 0 || intro.value.rolesOpen.length > 0 || !!intro.value.deckLink));

// The slide carousel: a scroll-snapping strip, with buttons and a counter kept in step with scrolling.
const track = ref<HTMLElement | null>(null);
const slideIndex = ref(0);
watch(activeFounder, () => (slideIndex.value = 0));
function onTrackScroll() {
  const box = track.value;
  if (box && box.clientWidth > 0) slideIndex.value = Math.round(box.scrollLeft / box.clientWidth);
}
function goToSlide(index: number) {
  const box = track.value;
  if (!box) return;
  const target = Math.max(0, Math.min(slides.value.length - 1, index));
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  box.scrollTo({ left: target * box.clientWidth, behavior: smooth ? "smooth" : "auto" });
  slideIndex.value = target;
}

const PROMPT_LABEL = Object.fromEntries(PROMPTS.map((prompt) => [prompt.id, prompt.label]));
const lookingFor = computed(() => {
  const each = intro.value;
  if (!each) return [];
  return [
    each.commitment !== "NONE" ? COMMITMENTS[each.commitment] : null,
    each.start !== "NONE" ? `Can start: ${START_TIMES[each.start].toLowerCase()}` : null,
    each.stage !== "NONE" ? `Stage: ${STAGES[each.stage].toLowerCase()}` : null,
    each.workMode !== "NONE" ? WORK_MODES[each.workMode] : null,
    each.compensation !== "NONE" ? COMPENSATIONS[each.compensation] : null,
  ].filter((label): label is string => label !== null);
});
const links = computed(() => {
  const each = intro.value;
  if (!each) return [];
  return [
    { href: each.linkedin, label: "LinkedIn", icon: Linkedin },
    { href: each.github, label: "GitHub", icon: Github },
    { href: each.website, label: "Website", icon: Globe },
  ].filter((link) => link.href);
});
const enlarged = ref<{ image: string; caption: string } | null>(null);
const lightbox = ref<HTMLDialogElement | null>(null);
watch(lightbox, (dialog) => dialog?.showModal(), { flush: "post" });

function closeLightbox() {
  lightbox.value?.close();
  enlarged.value = null;
}
watch(activeUser, closeLightbox);

// Needed skills, marked by how the viewer fits them (never on your own profile).
const me = useMe();
const { state: session } = useSession();
const viewerSkills = computed(() =>
  props.user === session.username || !me.profile ? null : me.profile.skills,
);
const needs = computed(() => {
  const needed = p.value?.neededSkills ?? [];
  const mine = viewerSkills.value;
  if (!mine) return needed.map((skill) => ({ skill, fit: "" as const }));
  const have = new Set(mine.map((skill) => SKILLS.canonical(skill)));
  const groups = new Set(mine.map((skill) => SKILLS.groupOf(skill)).filter((group) => group !== undefined));
  return needed.map((skill) => {
    const group = SKILLS.groupOf(skill);
    const fit = have.has(SKILLS.canonical(skill)) ? "have" : group !== undefined && groups.has(group) ? "related" : "";
    return { skill, fit: fit as "" | "have" | "related" };
  });
});
/** Why this person was recommended to you, in plain words (never on your own profile). */
const reasons = computed(() => (viewerSkills.value && me.profile && p.value ? matchReasons(me.profile, p.value) : []));
const needsYouHave = computed(() => needs.value.filter((need) => need.fit === "have").length);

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
  if (box && !props.flow) overflows.value = box.scrollHeight > box.clientHeight + 4;
}

/** The app's sticky top bar covers this much of the window (AppShell keeps `--bar-height` current). */
function barHeight(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-height")) || 0;
}

/**
 * Where each section sits relative to the bottom of what you can see: in the window for a
 * profile in the page's flow, in the profile's own box otherwise.
 */
function sectionsBelow(margin: number, selector: string): HTMLElement[] {
  const box = scroller.value;
  if (!box) return [];
  const sections = [...box.querySelectorAll<HTMLElement>(selector)];
  if (props.flow) return sections.filter((section) => section.getBoundingClientRect().top > window.innerHeight - margin);
  return sections.filter((section) => section.offsetTop > box.scrollTop + box.clientHeight - margin);
}

// Sections below the first screen start faded and slide in as they are reached.
function markSections() {
  if (!scroller.value) return;
  measure();
  for (const section of sectionsBelow(40, ".sec")) section.classList.add("pre");
}
function revealSections() {
  const below = new Set(sectionsBelow(30, ".sec.pre"));
  for (const section of scroller.value?.querySelectorAll<HTMLElement>(".sec.pre") ?? []) {
    if (!below.has(section)) section.classList.remove("pre");
  }
}
function onScroll() {
  if (props.flow) {
    const person = root.value;
    if (!person) return;
    // How far the profile has moved up under the top bar, out of how far it can.
    const bar = barHeight();
    const rect = person.getBoundingClientRect();
    const passed = bar - rect.top;
    const max = rect.height - (window.innerHeight - bar);
    progress.value = max > 0 ? Math.min(1, Math.max(0, passed / max)) : 0;
    compact.value = passed > 28;
    scrolled.value = passed > 16;
  } else {
    const box = scroller.value;
    if (!box) return;
    const max = box.scrollHeight - box.clientHeight;
    progress.value = max > 0 ? box.scrollTop / max : 0;
    compact.value = box.scrollTop > 28;
    scrolled.value = box.scrollTop > 16;
  }
  revealSections();
  onStripScroll();
}

// A profile in the page's flow follows the window's scrolling, but only while it is the one on show.
watch(
  () => props.flow && props.active,
  (following, _previous, onCleanup) => {
    if (!following) return;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onCleanup(() => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    });
  },
  { immediate: true },
);

let resizeObserver: ResizeObserver | undefined;
onMounted(async () => {
  await nextTick();
  markSections();
  playScore();
  if (props.flow) onScroll();
  if (scroller.value && !props.flow) {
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
watch([intro, gallery, slides], () => {
  measure();
  onScroll();
}, { flush: "post" });
watch(
  () => props.live,
  (live) => live && playScore(),
);
// A refreshed feed can change the score of the person on screen: show the new value.
watch(
  () => props.score,
  (now, before) => now !== before && playScore(false),
);

defineExpose({ scroller, onScroll });
</script>

<template>
  <div ref="root" class="person" :class="{ compact, scrolled, flow }">
    <div ref="scroller" class="scroll" @scroll.passive="!flow && onScroll()">
      <header class="head">
        <span class="progress" :style="{ transform: `scaleX(${progress})` }" aria-hidden="true"></span>
        <div class="orb">
          <svg v-if="score !== undefined" viewBox="0 0 112 112" aria-hidden="true">
            <circle class="track" cx="56" cy="56" r="52" />
            <circle class="value" cx="56" cy="56" r="52" :stroke-dasharray="RING" :stroke-dashoffset="ringOffset" />
          </svg>
          <Avatar :username="user" :size="92" class="orb-avatar" />
        </div>
        <div class="who">
          <div v-if="p" class="chips">
            <span class="chip outline">{{ ROLE_LABEL[p.role] }}</span>
            <span v-if="interested" class="chip dot">Interested in you</span>
          </div>
          <h2 class="name">
            {{ p?.name ?? user }}<span v-if="intro?.pronouns" class="pronouns">{{ intro.pronouns }}</span>
          </h2>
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

      <div v-if="profile === undefined" class="body" role="status"><span class="visually-hidden">Loading profile…</span>
        <div class="skeleton" style="height: 150px; border-radius: 18px"></div>
        <div class="skeleton" style="height: 14px; width: 30%"></div>
        <div class="skeleton" style="height: 28px; width: 70%"></div>
      </div>

      <div v-else-if="profile === 'missing'" class="body">
        <p class="unavailable">{{ user }} hasn't published a profile, so there is nothing more to show yet.</p>
      </div>

      <div v-else-if="p" class="body">
        <section v-if="reasons.length" class="sec why" aria-label="Why you match">
          <h3 class="label"><Sparkles :size="12" aria-hidden="true" /> Why you match</h3>
          <ul class="reasons">
            <li v-for="reason in reasons" :key="reason" class="reason">{{ reason }}</li>
          </ul>
        </section>

        <section v-if="isFounder && p.startupPitch" class="sec">
          <h3 class="label">Startup pitch</h3>
          <div class="pitch">
            <Sticker kind="bulb" tone="sun" :size="44" :rotate="12" :delay="0.3" class="pitch-sticker" />
            <blockquote>{{ p.startupPitch }}</blockquote>
          </div>

          <div v-if="slides.length" class="carousel" role="group" aria-roledescription="carousel" :aria-label="`${firstName}'s pitch slides`">
            <div ref="track" class="track" @scroll.passive="onTrackScroll">
              <button
                v-for="(item, index) in slides"
                :key="item.slide"
                type="button"
                class="slide"
                :aria-label="`Enlarge slide ${index + 1} of ${slides.length}${item.caption ? `: ${item.caption}` : ''}`"
                @click="enlarged = item"
              >
                <img :src="item.image" :alt="item.caption || `Slide ${index + 1} from ${firstName}`" loading="lazy" />
              </button>
            </div>
            <div class="carousel-bar">
              <p class="slide-caption">{{ slides[slideIndex]?.caption }}</p>
              <template v-if="slides.length > 1">
                <span class="mono slide-count" aria-live="polite">{{ slideIndex + 1 }} / {{ slides.length }}</span>
                <button type="button" class="step" aria-label="Previous slide" :disabled="slideIndex === 0" @click="goToSlide(slideIndex - 1)">
                  <ChevronLeft :size="16" />
                </button>
                <button type="button" class="step" aria-label="Next slide" :disabled="slideIndex >= slides.length - 1" @click="goToSlide(slideIndex + 1)">
                  <ChevronRight :size="16" />
                </button>
              </template>
            </div>
          </div>

          <dl v-if="pitchAnswers.length" class="answers">
            <div v-for="answer in pitchAnswers" :key="answer.label">
              <dt class="mono">{{ answer.label }}</dt>
              <dd>{{ answer.text }}</dd>
            </div>
          </dl>

          <div v-if="intro && hasPitchFacts" class="pitch-facts">
            <span v-if="intro.teamSize > 0" class="tag outline">
              <Users :size="13" aria-hidden="true" /> Team of {{ intro.teamSize }}
            </span>
            <span v-for="role in intro.rolesOpen" :key="role" class="tag role">Hiring: {{ role }}</span>
            <a v-if="intro.deckLink" :href="intro.deckLink" target="_blank" rel="noopener noreferrer nofollow" class="link deck">
              <ExternalLink :size="14" aria-hidden="true" /> Open the deck
            </a>
          </div>
        </section>

        <section v-if="isFounder && needs.length" class="sec">
          <h3 class="label">Skills {{ firstName }} needs</h3>
          <div class="tags">
            <span
              v-for="need in needs"
              :key="need.skill"
              class="tag need"
              :class="need.fit"
              :title="need.fit === 'have' ? 'You have this skill' : need.fit === 'related' ? 'You have a related skill' : undefined"
            >
              <Check v-if="need.fit === 'have'" :size="13" aria-hidden="true" />
              {{ need.skill }}
              <span v-if="need.fit" class="visually-hidden">({{ need.fit === "have" ? "you have this" : "you have something related" }})</span>
            </span>
          </div>
          <p v-if="viewerSkills" class="need-note muted">
            {{ needsYouHave ? `You have ${needsYouHave} of the ${needs.length}.` : "You don't list any of these yet." }}
          </p>
        </section>

        <section v-if="lookingFor.length" class="sec">
          <h3 class="label">Looking for</h3>
          <div class="tags">
            <span v-for="label in lookingFor" :key="label" class="tag outline">{{ label }}</span>
          </div>
        </section>

        <section v-if="intro?.favorites?.length" class="sec">
          <h3 class="label">A few favorites</h3>
          <ul class="favorites">
            <li v-for="entry in intro.favorites" :key="entry.favorite" class="favorite">
              <span class="favorite-icon" aria-hidden="true"><component :is="favoriteIcon(entry.favorite)" :size="18" /></span>
              <span class="favorite-text">
                <span class="favorite-kind mono">{{ favoriteLabel(entry.favorite) }}</span>
                <span class="favorite-answer">{{ entry.answer }}</span>
              </span>
            </li>
          </ul>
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

        <section v-if="intro?.prompts.length" class="sec">
          <h3 class="label">In their words</h3>
          <div class="prompts">
            <figure v-for="entry in intro.prompts" :key="entry.prompt" class="prompt-card">
              <figcaption class="mono">{{ PROMPT_LABEL[entry.prompt] ?? entry.prompt }}</figcaption>
              <p>{{ entry.answer }}</p>
            </figure>
          </div>
        </section>

        <section v-if="gallery.length" class="sec">
          <h3 class="label">Gallery</h3>
          <div class="gallery-wrap">
          <div ref="strip" class="gallery" @scroll.passive="onStripScroll">
            <button
              v-for="item in gallery"
              :key="item.photo"
              type="button"
              class="shot"
              :aria-label="item.caption ? `Enlarge: ${item.caption}` : 'Enlarge photo'"
              @click="enlarged = item"
            >
              <img :src="item.image" :alt="item.caption || `Photo from ${firstName}`" loading="lazy" />
              <span v-if="item.caption" class="shot-caption">{{ item.caption }}</span>
            </button>
          </div>
          <button v-if="canBack" type="button" class="strip-step back" aria-label="Previous photos" @click="scrollStrip(-1)">
            <ChevronLeft :size="18" aria-hidden="true" />
          </button>
          <button v-if="canForward" type="button" class="strip-step forward" aria-label="More photos" @click="scrollStrip(1)">
            <ChevronRight :size="18" aria-hidden="true" />
          </button>
          </div>
        </section>

        <section ref="details" class="sec">
          <h3 class="label">Details</h3>
          <dl class="facts">
            <div v-if="p.major"><dt>Studies</dt><dd>{{ p.major }}</dd></div>
            <div><dt>Hours per week</dt><dd>{{ hoursRange(p.availability).label }}</dd></div>
            <div><dt>Graduates</dt><dd>{{ p.graduationYear }}</dd></div>
            <div v-if="intro?.languages.length"><dt>Languages</dt><dd>{{ intro.languages.join(", ") }}</dd></div>
          </dl>
        </section>

        <section v-if="links.length" class="sec">
          <h3 class="label">Links</h3>
          <div class="links">
            <a v-for="link in links" :key="link.label" :href="link.href" target="_blank" rel="noopener noreferrer nofollow" class="link">
              <component :is="link.icon" :size="15" />
              {{ link.label }}
            </a>
          </div>
        </section>

        <p class="end mono">End of {{ firstName }}'s profile</p>
      </div>
    </div>
    <Teleport to="body">
      <dialog
        v-if="enlarged"
        ref="lightbox"
        class="lightbox"
        :aria-label="enlarged.caption || 'Photo'"
        @keydown.stop
        @cancel.prevent="closeLightbox"
        @click.self="closeLightbox"
      >
        <button type="button" class="lightbox-close" aria-label="Close photo" autofocus @click="closeLightbox"><X :size="18" /></button>
        <img :src="enlarged.image" :alt="enlarged.caption || 'Photo'" />
        <p v-if="enlarged.caption">{{ enlarged.caption }}</p>
      </dialog>
    </Teleport>
    <span v-if="cue && p && overflows && !flow" class="cue" aria-hidden="true">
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
/* In the page's flow the window scrolls, and the header pins just under the app's top bar. */
.person.flow {
  height: auto;
}
.flow .scroll {
  flex: none;
  overflow: visible;
}
.flow .head {
  top: var(--bar-height, 0px);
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
}
.compact .orb {
  width: 52px;
  height: 52px;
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
.why .label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}
.reason {
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--success-tint);
  color: var(--success);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.35;
}
.carousel {
  margin-top: 12px;
}
.track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  border-radius: var(--radius-md);
  background: var(--band);
}
.track::-webkit-scrollbar {
  display: none;
}
.slide {
  flex: 0 0 100%;
  aspect-ratio: 16 / 9;
  padding: 0;
  border: none;
  background: none;
  scroll-snap-align: start;
  cursor: zoom-in;
}
.slide img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.carousel-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  margin-top: 6px;
}
.slide-caption {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.slide-count {
  font-size: 12px;
  color: var(--muted);
}
.step {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: var(--band);
  color: var(--ink);
  cursor: pointer;
}
.step:disabled {
  opacity: 0.35;
  cursor: default;
}
.answers {
  display: grid;
  gap: 8px;
  margin: 12px 0 0;
}
.answers div {
  padding: 12px 14px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px var(--line);
}
.answers dt {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 4px;
}
.answers dd {
  margin: 0;
  line-height: 1.45;
  color: var(--ink);
  white-space: pre-line;
}
.pitch-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
}
.pitch-facts .tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.tag.role {
  background: var(--notice-tint);
  color: var(--ink);
}
.link.deck {
  background: var(--ink);
  color: var(--on-ink);
  box-shadow: none;
}
.link.deck:hover {
  background: var(--ink);
  opacity: 0.88;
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
  color: var(--on-ink);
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
.pronouns {
  margin-left: 0.5em;
  font-size: 0.45em;
  font-weight: 400;
  color: var(--muted);
  vertical-align: middle;
  letter-spacing: 0;
}
.tag.outline {
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--line-strong);
}
.tag.need {
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--line-strong);
}
.tag.need.have {
  background: var(--success-tint);
  box-shadow: none;
  color: var(--success);
}
.tag.need.related {
  box-shadow: inset 0 0 0 1px var(--success);
}
.need-note {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
}
.favorites {
  display: grid;
  gap: 8px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}
.favorite {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px 10px 10px;
  border-radius: 14px;
  background: var(--band);
}
.favorite-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--canvas);
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--line);
}
.favorite-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.favorite-kind {
  font-size: 11px;
  color: var(--muted);
}
.favorite-answer {
  color: var(--ink);
  font-weight: 500;
  overflow-wrap: anywhere;
}
.prompts {
  display: grid;
  gap: 10px;
}
.prompt-card {
  margin: 0;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--band);
}
.prompt-card figcaption {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 4px;
}
.prompt-card p {
  margin: 0;
  line-height: 1.45;
}
.gallery-wrap {
  position: relative;
}
/* A sideways strip: each photo snaps into place and the next one peeks in from the right. */
.gallery {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  touch-action: pan-x pan-y;
}
.gallery::-webkit-scrollbar {
  display: none;
}
.strip-step {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--canvas);
  color: var(--ink);
  box-shadow: var(--shadow-lift);
  transform: translateY(-50%);
  cursor: pointer;
}
.strip-step::after {
  content: "";
  position: absolute;
  inset: -4px;
}
.strip-step.back {
  left: 8px;
}
.strip-step.forward {
  right: 8px;
}
.shot {
  position: relative;
  flex: 0 0 min(420px, 78%);
  scroll-snap-align: start;
  padding: 0;
  border: none;
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  cursor: zoom-in;
  background: var(--band);
}
.shot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.shot-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 6px 8px;
  font-size: 12px;
  text-align: left;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px var(--line-strong);
  color: inherit;
  text-decoration: none;
  font-size: 14px;
}
.link:hover {
  background: var(--band);
}
.lightbox {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  border: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  background: rgba(20, 20, 20, 0.82);
  cursor: zoom-out;
}
.lightbox[open] {
  display: flex;
}
.lightbox::backdrop {
  background: transparent;
}
.lightbox img {
  max-width: min(92vw, 1200px);
  max-height: 80vh;
  border-radius: 12px;
  cursor: default;
}
.lightbox p {
  margin: 0;
  color: #fff;
}
.lightbox-close {
  position: absolute;
  top: 16px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #000;
  cursor: pointer;
}
</style>
