<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ArrowDown, Check, ChevronLeft, ChevronRight, ExternalLink, Github, Globe, Linkedin, Users, X } from "lucide-vue-next";
import { COMMITMENTS, COMPENSATIONS, PROMPTS, STAGES, START_TIMES, WORK_MODES } from "../../../src/concepts/prompts.ts";
import { INTERESTS, SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
import { PORTRAIT_PALETTE, defaultPortrait, tintOf } from "../../../src/concepts/portraits.ts";
import { portraitOf } from "../state/portraits.ts";
import { matchReasons } from "../../../src/concepts/reasons.ts";
import { useMe } from "../state/me.ts";
import { favoriteIcon, favoriteLabel } from "../state/favorites.ts";
import { useSession } from "../state/session.ts";
import { galleryOf, introductionOf, loadGallery, loadIntroduction, loadSlides, slidesOf } from "../state/extras.ts";
import { type ProfileState, ROLE_LABEL } from "../state/profiles.ts";
import { percent } from "../state/format.ts";
import Avatar from "./Avatar.vue";

/**
 * One person's profile as a portfolio sheet: their first name as a wide wordmark with the
 * portrait set inside it, the fit as a callout, then three columns (portrait, hello, what they
 * need and when they're free), a torn band with what they're building, the pitch, their words
 * and the rest. Once the name scrolls away a slim bar with the name, fit and a progress line
 * pins to the top, and later sections slide in as they come into view. The columns and the
 * wordmark size follow the profile's own width (container queries), so a narrow sheet on a wide
 * screen lays out like a phone.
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
/** The wordmark: the slim bar appears once it has scrolled out of view. */
const nameEl = ref<HTMLElement | null>(null);
const progress = ref(0);
const compact = ref(false);
const scrolled = ref(false);
/** Whether there is anything below the fold; the scroll cue only makes sense then. */
const overflows = ref(false);

const p = computed(() => (props.profile && props.profile !== "missing" ? props.profile : null));
const isFounder = computed(() => p.value?.role === "FOUNDER" || p.value?.role === "BOTH");
const firstName = computed(() => p.value?.name.trim().split(/\s+/)[0] ?? props.user);
/** "O." after the first name: others' names arrive as "Lena O."; your own full name is shortened the same way. */
const initial = computed(() => {
  const words = p.value?.name.trim().split(/\s+/) ?? [];
  if (words.length < 2) return "";
  const last = words[words.length - 1]!;
  return last.length <= 2 ? last : `${last[0]}.`;
});
/** Roughly how many letters wide the wordmark is, so it can be sized to fit its box. */
const wordLength = computed(() => Math.max(3, firstName.value.length + (initial.value ? initial.value.length + 0.5 : 0)));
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
const needsRelated = computed(() => needs.value.filter((need) => need.fit === "related").length);
const NEED_TAG = { have: "You have this", related: "Close to yours", "": "" } as const;

/** A builder's skills, marked against what you (a founder) need. */
const skillRows = computed(() => {
  const skills = p.value?.skills ?? [];
  const wanted = viewerSkills.value && me.profile ? me.profile.neededSkills : [];
  const keys = new Set(wanted.map((skill) => SKILLS.canonical(skill)));
  const groups = new Set(wanted.map((skill) => SKILLS.groupOf(skill)).filter((group) => group !== undefined));
  return skills.map((skill) => {
    const group = SKILLS.groupOf(skill);
    const fit = keys.has(SKILLS.canonical(skill)) ? "have" : group !== undefined && groups.has(group) ? "related" : "";
    return { skill, fit: fit as "" | "have" | "related", tag: fit === "have" ? "You need this" : fit === "related" ? "Close to your needs" : "" };
  });
});

/**
 * Color for the lower half. Their prompts take the person's own portrait color (the same one
 * their avatar uses), and interests and favorites cycle through the portrait palette. Anything
 * you share with them switches to the olive match colors instead.
 */
const personColor = computed(() => (portraitOf(props.user) ?? defaultPortrait(props.user)).color);
const colorVars = computed(() => ({ "--you": personColor.value, "--you-tint": tintOf(personColor.value) }));
/** The palette colors used as accents; the bold blue only appears as someone's own avatar color. */
const ACCENTS = PORTRAIT_PALETTE.filter((entry) => entry.label !== "Blue");
function swatch(index: number) {
  const entry = ACCENTS[index % ACCENTS.length]!;
  return { "--c": entry.color, "--t": entry.tint };
}
/** The first prompt is in their own color; later ones take the next palette colors. */
function promptColor(index: number) {
  const start = Math.max(0, ACCENTS.findIndex((entry) => entry.color === personColor.value));
  const entry = ACCENTS[(start + index * 2) % ACCENTS.length]!;
  return { "--you": entry.color, "--you-tint": entry.tint };
}
const skillPills = computed(() => {
  const mine = new Set((viewerSkills.value ?? []).map((skill) => SKILLS.canonical(skill)));
  return (p.value?.skills ?? []).map((skill) => ({ skill, shared: mine.has(SKILLS.canonical(skill)) }));
});
const interestPills = computed(() => {
  const mine = new Set(viewerSkills.value && me.profile ? me.profile.interests.map((interest) => INTERESTS.canonical(interest)) : []);
  return (p.value?.interests ?? []).map((interest, index) => ({
    interest,
    shared: mine.has(INTERESTS.canonical(interest)),
    style: swatch(index + 1),
  }));
});

/** The callout under the name: the strongest reason, or what the fit is made of. */
const fitWhy = computed(() => {
  const first = reasons.value[0];
  return first ? first[0]!.toLowerCase() + first.slice(1) : "from skills, interests, hours and location";
});

/** The torn band: what a founder is building, or the areas a builder wants to work in. */
const band = computed(() => {
  if (!p.value) return null;
  if (isFounder.value && p.value.startupPitch?.trim()) return { label: `What ${firstName.value} is building`, text: p.value.startupPitch.trim(), long: p.value.startupPitch.trim().length > 70 };
  if (!isFounder.value && p.value.interests.length) {
    const text = p.value.interests.length <= 1 ? p.value.interests[0]! : `${p.value.interests.slice(0, -1).join(", ")} and ${p.value.interests.at(-1)}`;
    return { label: `What ${firstName.value} wants to work on`, text, long: text.length > 70 };
  }
  return null;
});

/** When and how they can work, from the profile and their introduction; only what they stated. */
const availability = computed(() => {
  const profile = p.value;
  if (!profile) return [];
  const each = intro.value;
  const rows: { k: string; v: string }[] = [{ k: "Hours", v: `${hoursRange(profile.availability).label} a week` }];
  if (each && each.start !== "NONE") rows.push({ k: "Starts", v: START_TIMES[each.start] });
  if (each && each.commitment !== "NONE") rows.push({ k: "Commitment", v: COMMITMENTS[each.commitment] });
  if (each && each.workMode !== "NONE") rows.push({ k: "Works", v: WORK_MODES[each.workMode] });
  if (each && each.compensation !== "NONE") rows.push({ k: "Pay", v: COMPENSATIONS[each.compensation] });
  if (each && each.stage !== "NONE" && isFounder.value) rows.push({ k: "Stage", v: STAGES[each.stage] });
  if (profile.location.trim()) rows.push({ k: "Based", v: profile.location.trim() });
  if (each?.languages.length) rows.push({ k: "Languages", v: each.languages.join(", ") });
  return rows;
});

const experience = computed(() =>
  (p.value?.experience ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean),
);

// The fit counts up. `animate` is false for a score change on a card already in focus.
const shown = ref(0);
function playScore(animate = true) {
  if (props.score === undefined) return;
  const target = percent(props.score);
  if (!animate || !props.live || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shown.value = target;
    return;
  }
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
/** Whether the wordmark's lower half has moved above `top` (the top bar, or the sheet's own top). */
function nameGone(top: number): boolean {
  const rect = nameEl.value?.getBoundingClientRect();
  return !!rect && rect.height > 0 && rect.top + rect.height / 2 < top;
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
    compact.value = nameGone(bar);
    scrolled.value = passed > 16;
  } else {
    const box = scroller.value;
    if (!box) return;
    const max = box.scrollHeight - box.clientHeight;
    progress.value = max > 0 ? box.scrollTop / max : 0;
    compact.value = nameGone(box.getBoundingClientRect().top);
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
  <div ref="root" class="person" :class="{ compact, scrolled, flow }" :style="colorVars">
    <div ref="scroller" class="scroll" @scroll.passive="!flow && onScroll()">
      <!-- Pins to the top once the wordmark has scrolled away; it takes no room of its own. -->
      <div class="mini" aria-hidden="true">
        <div class="mini-bar">
          <Avatar :username="user" :size="32" />
          <span class="mini-name">{{ initial ? `${firstName} ${initial}` : firstName }}</span>
          <span v-if="score !== undefined" class="mini-fit">{{ shown }}% fit</span>
          <span class="progress" :style="{ transform: `scaleX(${progress})` }"></span>
        </div>
      </div>

      <div v-if="profile === undefined" class="hero" role="status"><span class="visually-hidden">Loading profile…</span>
        <div class="skeleton" style="height: 14px; width: 30%"></div>
        <div class="skeleton" style="height: 96px; width: 70%; margin: 16px auto 0"></div>
        <div class="skeleton" style="height: 150px; margin-top: 28px"></div>
      </div>

      <div v-else-if="profile === 'missing'" class="hero">
        <p class="unavailable">{{ user }} hasn't published a profile, so there is nothing more to show yet.</p>
      </div>

      <template v-else-if="p">
        <section class="hero">
          <div class="kicker wide-label">
            <span>{{ ROLE_LABEL[p.role] }} / {{ p.university }}</span>
            <span>Class of {{ p.graduationYear }}</span>
          </div>
          <h2 ref="nameEl" class="wordmark" :style="{ '--len': wordLength }">
            <span class="visually-hidden">{{ p.name }}</span>
            <span class="word-line" aria-hidden="true">
              <span>{{ firstName }}</span>
              <span v-if="initial">{{ initial }}</span>
            </span>
          </h2>
          <div v-if="score !== undefined || interested" class="callout-row">
            <div v-if="score !== undefined" class="callout">
              <svg width="28" height="40" viewBox="0 0 28 40" aria-hidden="true" class="callout-arrow">
                <path d="M14 39 V5 M9 10 L14 4 L19 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
              </svg>
              <p class="fit-tag">
                <span class="fit-num">{{ shown }}%</span>
                <span class="fit-text">
                  <span class="fit-what">fit with you</span>
                  <span class="fit-why">{{ fitWhy }}</span>
                </span>
              </p>
            </div>
            <p v-if="interested" class="interested wide-label">Interested in you</p>
          </div>
        </section>

        <section class="cols">
          <div class="col frame-col">
            <div class="frame">
              <span class="frame-tag">{{ user }}.png</span>
              <Avatar :username="user" :size="240" class="frame-avatar" />
              <span class="handle tl"></span><span class="handle tr"></span><span class="handle bl"></span><span class="handle br"></span>
              <span class="handle tc"></span><span class="handle bc"></span>
            </div>
          </div>

          <div class="col">
            <h3 class="sheet-title big">Hello</h3>
            <p class="hello">Hi, I'm {{ firstName }}<template v-if="intro?.pronouns"> ({{ intro.pronouns }})</template>.</p>
            <ul v-if="experience.length > 1" class="built">
              <li v-for="(line, index) in experience" :key="index">{{ line }}</li>
            </ul>
            <p v-else-if="experience.length === 1" class="prose">{{ experience[0] }}</p>
            <p v-else class="muted">{{ firstName }} hasn't added {{ isFounder ? "their background" : "what they've built" }} yet.</p>
            <ul v-if="reasons.length" class="reasons" aria-label="Why you match">
              <li v-for="reason in reasons" :key="reason" class="reason">{{ reason }}</li>
            </ul>
            <h3 class="sheet-title">Studies</h3>
            <p v-if="p.major" class="strong">{{ p.major }}</p>
            <p class="soft">{{ p.university }}, class of {{ p.graduationYear }}</p>
          </div>

          <div class="col">
            <template v-if="isFounder && needs.length">
              <h3 class="sheet-title">Needs</h3>
              <ul class="rows">
                <li v-for="need in needs" :key="need.skill" class="row-item" :class="need.fit && ['match', need.fit]">
                  <span class="dot" aria-hidden="true"><Check v-if="need.fit === 'have'" :size="11" /></span>
                  <span class="row-text">{{ need.skill }}</span>
                  <span v-if="need.fit" class="row-tag">{{ NEED_TAG[need.fit] }}</span>
                </li>
              </ul>
              <p v-if="viewerSkills" class="note">
                {{
                  needsYouHave
                    ? `You have ${needsYouHave} of the ${needs.length}.`
                    : needsRelated
                      ? `You have something related to ${needsRelated} of the ${needs.length}.`
                      : "You don't list any of these yet."
                }}
              </p>
            </template>
            <template v-else-if="!isFounder && skillRows.length">
              <h3 class="sheet-title">Skills</h3>
              <ul class="rows">
                <li v-for="row in skillRows" :key="row.skill" class="row-item" :class="row.fit && ['match', row.fit]">
                  <span class="dot" aria-hidden="true"><Check v-if="row.fit === 'have'" :size="11" /></span>
                  <span class="row-text">{{ row.skill }}</span>
                  <span v-if="row.tag" class="row-tag">{{ row.tag }}</span>
                </li>
              </ul>
            </template>
            <h3 class="sheet-title">Availability</h3>
            <dl class="facts">
              <template v-for="fact in availability" :key="fact.k">
                <dt>{{ fact.k }}</dt>
                <dd>{{ fact.v }}</dd>
              </template>
            </dl>
          </div>
        </section>

        <section v-if="band" class="band" :class="{ long: band.long }">
          <div class="band-inner">
            <div class="band-text">
              <p class="wide-label band-label">{{ band.label }}</p>
              <p class="band-big">{{ band.text }}</p>
            </div>
          </div>
        </section>

        <div class="body">
          <section v-if="isFounder && (slides.length || pitchAnswers.length || hasPitchFacts)" class="sec">
            <h3 class="sheet-title big">The pitch</h3>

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
                <dt class="wide-label">{{ answer.label }}</dt>
                <dd>{{ answer.text }}</dd>
              </div>
            </dl>

            <div v-if="intro && hasPitchFacts" class="pitch-facts">
              <span v-if="intro.teamSize > 0" class="pill">
                <Users :size="13" aria-hidden="true" /> Team of {{ intro.teamSize }}
              </span>
              <span v-for="role in intro.rolesOpen" :key="role" class="pill">Hiring: {{ role }}</span>
              <a v-if="intro.deckLink" :href="intro.deckLink" target="_blank" rel="noopener noreferrer nofollow" class="pill solid">
                <ExternalLink :size="14" aria-hidden="true" /> Open the deck
              </a>
            </div>
          </section>

          <section v-if="intro?.prompts.length || isFounder || intro?.favorites?.length" class="sec words">
            <div v-if="intro?.prompts.length" class="prompts">
              <figure v-for="(entry, index) in intro.prompts" :key="entry.prompt" class="prompt" :class="{ lead: index === 0 }" :style="index === 0 ? undefined : promptColor(index)">
                <span class="quote" aria-hidden="true">&ldquo;</span>
                <figcaption class="wide-label">{{ PROMPT_LABEL[entry.prompt] ?? entry.prompt }}</figcaption>
                <p>{{ entry.answer }}</p>
              </figure>
            </div>
            <div class="side">
              <div v-if="isFounder">
                <h3 class="wide-label side-title">Skills</h3>
                <div class="pills">
                  <span v-for="item in skillPills" :key="item.skill" class="pill soft" :class="{ shared: item.shared }">
                    <Check v-if="item.shared" :size="13" aria-hidden="true" />{{ item.skill }}<span v-if="item.shared" class="visually-hidden"> (you have this too)</span>
                  </span>
                </div>
              </div>
              <div v-if="isFounder && p.interests.length">
                <h3 class="wide-label side-title">Interests</h3>
                <div class="pills">
                  <span v-for="item in interestPills" :key="item.interest" class="pill tinted" :class="{ shared: item.shared }" :style="item.style">
                    <Check v-if="item.shared" :size="13" aria-hidden="true" /><span v-else class="swatch" aria-hidden="true"></span>{{ item.interest }}<span v-if="item.shared" class="visually-hidden"> (you share this)</span>
                  </span>
                </div>
              </div>
              <div v-if="intro?.favorites?.length">
                <h3 class="wide-label side-title">A few favorites</h3>
                <ul class="favorites">
                  <li v-for="(entry, index) in intro.favorites" :key="entry.favorite" class="favorite" :style="swatch(index + 3)">
                    <span class="favorite-icon" aria-hidden="true"><component :is="favoriteIcon(entry.favorite)" :size="16" /></span>
                    <span class="favorite-kind">{{ favoriteLabel(entry.favorite) }}</span>
                    <span class="favorite-answer">{{ entry.answer }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section v-if="gallery.length" class="sec">
            <h3 class="sheet-title">Gallery</h3>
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

          <section v-if="links.length" class="sec">
            <h3 class="wide-label side-title">Links</h3>
            <div class="pills">
              <a v-for="link in links" :key="link.label" :href="link.href" target="_blank" rel="noopener noreferrer nofollow" class="pill link">
                <component :is="link.icon" :size="15" />
                {{ link.label }}
              </a>
            </div>
          </section>

          <!-- The gallery starts loading when this line approaches, so it is always rendered. -->
          <p ref="details" class="end wide-label">End of {{ firstName }}'s profile</p>
        </div>
      </template>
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
/* The profile sizes itself to its own box: Discover's page, the 480 px sheet, or a phone. */
.person {
  --pad: 24px;
  container: person / inline-size;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--canvas);
}
@container person (max-width: 720px) {
  .scroll {
    --pad: 16px;
  }
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
/* In the page's flow the window scrolls, and the slim bar pins just under the app's top bar. */
.person.flow {
  height: auto;
}
.flow .scroll {
  flex: none;
  overflow: visible;
}

.wide-label {
  font-family: var(--font-wide);
  font-weight: 700;
  font-stretch: 110%;
  font-size: 12px;
  line-height: 1.35;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

/* The slim bar: no room of its own, it fades in once the wordmark has scrolled away. */
.mini {
  position: sticky;
  top: 0;
  z-index: 5;
  height: 0;
}
.flow .mini {
  top: var(--bar-height, 0px);
}
.mini-bar {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 52px;
  padding: 0 var(--pad);
  background: var(--canvas);
  border-bottom: 1px solid var(--line);
  opacity: 0;
  transform: translateY(-6px);
  pointer-events: none;
  transition:
    opacity 0.25s ease,
    transform 0.3s var(--ease-out);
}
.compact .mini-bar {
  opacity: 1;
  transform: none;
}
.mini-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-wide);
  font-weight: 800;
  font-stretch: 125%;
  font-size: 15px;
  text-transform: uppercase;
  color: var(--ink);
}
.mini-fit {
  flex: none;
  margin-left: auto;
  padding: 4px 8px;
  border: 1px solid var(--sheet-line);
  background: var(--sheet-tone);
  color: var(--ink);
  font-family: var(--font-wide);
  font-weight: 700;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.progress {
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 100%;
  height: 2px;
  background: var(--sheet-line);
  transform-origin: left;
}

/* The name, sized to fit its box whatever its length, with the portrait set inside it. */
.hero {
  padding: 28px var(--pad) 36px;
}
.kicker {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 16px;
  color: var(--ink);
}
.wordmark {
  margin: 12px 0 0;
  font-family: var(--font-wide);
  font-weight: 900;
  font-stretch: 125%;
  font-size: clamp(32px, calc((100cqi - 2 * var(--pad)) / (0.93 * var(--len))), 150px);
  line-height: 0.9;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  text-align: center;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.word-line {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 0.3em;
  max-width: 100%;
  animation: mask-rise 0.7s var(--ease-out) both;
}
.callout-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 4px 20px;
  margin-top: 6px;
  animation: rise 0.6s var(--ease-out) 0.2s both;
}
.callout {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  color: var(--sheet-line);
}
.callout-arrow {
  flex: none;
}
.fit-tag {
  display: flex;
  align-items: stretch;
  min-width: 0;
  margin: 18px 0 0;
  border: 1.5px solid var(--sheet-line);
  background: var(--canvas);
  line-height: 1;
}
.fit-num {
  display: grid;
  place-items: center;
  padding: 8px 10px;
  border-right: 1.5px solid var(--sheet-line);
  background: var(--sheet-tone);
  color: var(--ink);
  font-family: var(--font-wide);
  font-weight: 800;
  font-stretch: 112%;
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
.fit-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 8px 12px;
}
.fit-what {
  font-family: var(--font-wide);
  font-weight: 700;
  font-size: 14px;
  color: var(--ink);
}
.fit-why {
  max-width: 36ch;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.35;
  color: var(--sheet-line);
}
.interested {
  margin: 18px 0 0;
  padding: 7px 12px;
  border: 1px solid var(--match-line);
  background: var(--match-tint);
  color: var(--match-ink);
}

/* Three columns: the portrait, hello and studies, then needs and availability. */
.cols {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 5fr) minmax(0, 4fr);
  gap: 40px;
  align-items: start;
  padding: 8px var(--pad) 64px;
}
.cols > .col {
  min-width: 0;
  animation: rise 0.6s var(--ease-out) both;
}
.cols > .col:nth-child(2) {
  animation-delay: 0.08s;
}
.cols > .col:nth-child(3) {
  animation-delay: 0.16s;
}
@container person (max-width: 900px) {
  .cols {
    grid-template-columns: minmax(150px, 2fr) minmax(0, 5fr);
    gap: 32px 28px;
  }
  .frame-col {
    grid-row: span 2;
  }
}
@container person (max-width: 560px) {
  .cols {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
    padding-bottom: 48px;
  }
  .frame-col {
    grid-row: auto;
    width: min(200px, 60%);
  }
}
.frame {
  position: relative;
  aspect-ratio: 1;
  margin-top: 24px;
  padding: 10px;
  border: 1.5px solid var(--sheet-line);
}
.frame-avatar {
  display: block;
  width: 100% !important;
  height: 100% !important;
  border-radius: 0 !important;
}
.frame-avatar::after {
  display: none;
}
.frame-tag {
  position: absolute;
  left: -1.5px;
  top: -24px;
  max-width: calc(100% + 3px);
  padding: 5px 7px;
  overflow: hidden;
  border: 1.5px solid var(--sheet-line);
  border-bottom: 0;
  background: var(--sheet-tone);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.handle {
  position: absolute;
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--sheet-line);
  background: var(--canvas);
}
.handle.tl {
  left: -5px;
  top: -5px;
}
.handle.tr {
  right: -5px;
  top: -5px;
}
.handle.bl {
  left: -5px;
  bottom: -5px;
}
.handle.br {
  right: -5px;
  bottom: -5px;
}
.handle.tc,
.handle.bc {
  left: 50%;
  margin-left: -4px;
}
.handle.tc {
  top: -5px;
}
.handle.bc {
  bottom: -5px;
}

.sheet-title {
  margin: 32px 0 10px;
  font-family: var(--font-wide);
  font-weight: 900;
  font-stretch: 125%;
  font-size: 24px;
  line-height: 1;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--ink);
}
.sheet-title.big {
  margin-top: 0;
  font-size: clamp(34px, 5cqi, 54px);
  line-height: 0.9;
}
.col > .sheet-title:first-child {
  margin-top: 0;
}
.hello {
  margin: 14px 0 8px;
  font-weight: 600;
  color: var(--ink);
}
.prose {
  margin: 0;
  max-width: 62ch;
  color: var(--text);
}
.muted {
  margin: 0;
  color: var(--muted);
}
.built {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--text);
}
.built li {
  position: relative;
  padding-left: 18px;
}
.built li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.6em;
  width: 7px;
  height: 7px;
  background: var(--sheet-line);
}
.reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
}
.reason {
  padding: 5px 10px;
  background: var(--match-tint);
  color: var(--match-ink);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.35;
}
.strong {
  margin: 0;
  font-weight: 600;
  color: var(--ink);
}
.soft {
  margin: 0;
  color: var(--text);
}
.rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.row-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--line-strong);
  background: var(--canvas);
}
.row-item.match {
  border-color: var(--match-line);
  background: var(--match-tint);
}
.dot {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  color: var(--canvas);
}
.match .dot {
  border-color: var(--match-ink);
  background: var(--match-ink);
}
/* A related skill: an open olive ring; an exact one is filled with a check. */
.match.related .dot {
  background: transparent;
}
.row-text {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.row-tag {
  flex: none;
  max-width: 45%;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.25;
  text-align: right;
  color: var(--match-ink);
}
.note {
  margin: 8px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}
.facts {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px 16px;
  margin: 0;
}
.facts dt {
  padding-top: 3px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.facts dd {
  margin: 0;
  font-weight: 600;
  color: var(--ink);
  overflow-wrap: anywhere;
}

/* The torn band: what they are building, set large on the light tone. */
.band {
  padding: 72px 0 64px;
  background: var(--sheet-tone);
  clip-path: polygon(0 18px, 6% 6px, 13% 20px, 21% 4px, 30% 16px, 38% 2px, 47% 18px, 55% 6px, 64% 20px, 72% 4px, 81% 16px, 89% 3px, 100% 15px, 100% calc(100% - 14px), 92% calc(100% - 2px), 83% calc(100% - 18px), 74% calc(100% - 5px), 65% calc(100% - 17px), 56% calc(100% - 3px), 46% calc(100% - 19px), 37% calc(100% - 6px), 27% calc(100% - 16px), 18% calc(100% - 2px), 9% calc(100% - 15px), 0 calc(100% - 4px));
}
.band-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  padding: 0 var(--pad);
}
.band-text {
  flex: 1 1 420px;
  min-width: 0;
}
.band-label {
  margin: 0 0 12px;
  color: var(--muted);
}
.band-big {
  margin: 0;
  font-family: var(--font-wide);
  font-weight: 900;
  font-stretch: 125%;
  font-size: clamp(34px, 7.4cqi, 104px);
  line-height: 0.92;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.band.long .band-big {
  font-size: clamp(24px, 4cqi, 52px);
  font-stretch: 112%;
  line-height: 1.05;
  letter-spacing: -0.01em;
  text-transform: none;
}
@container person (max-width: 640px) {
  .band {
    padding: 56px 0 48px;
  }
}

.body {
  display: flex;
  flex-direction: column;
  gap: 56px;
  padding: 64px var(--pad) 48px;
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
.carousel {
  margin-top: 20px;
}
.track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  border: 1px solid var(--line-strong);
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
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.carousel-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-top: 6px;
}
.slide-caption {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: var(--text-sm);
  color: var(--muted);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.slide-count {
  font-size: 12px;
  color: var(--muted);
}
.step {
  position: relative;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line-strong);
  background: var(--canvas);
  color: var(--ink);
  cursor: pointer;
}
.step::after {
  content: "";
  position: absolute;
  inset: -5px;
}
.step:disabled {
  opacity: 0.35;
  cursor: default;
}
.answers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  margin: 24px 0 0;
  border-top: 2px solid var(--ink);
}
.answers div {
  padding: 18px 28px 8px 0;
}
.answers dt {
  margin-bottom: 8px;
  color: var(--ink);
}
.answers dd {
  max-width: 36ch;
  margin: 0;
  font-size: 17px;
  line-height: 1.45;
  color: var(--ink);
  white-space: pre-line;
}
.pitch-facts,
.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pitch-facts {
  margin-top: 20px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 4px 11px;
  border: 1px solid var(--ink);
  background: var(--canvas);
  color: var(--ink);
  font-size: 14px;
  text-decoration: none;
}
.pill.solid {
  background: var(--ink);
  color: var(--on-ink);
}
.pill.soft,
.pill.tinted {
  border-color: transparent;
  background: var(--sheet-tone);
}
.pill.tinted {
  background: var(--t);
}
.swatch {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
}
/* Something you share with them: the olive match colors, with a check. */
.pill.shared {
  border-color: var(--match-line);
  background: var(--match-tint);
  color: var(--match-ink);
  font-weight: 600;
}
.pill.link,
.pill.solid {
  min-height: 44px;
  padding: 0 14px;
  transition: background-color var(--dur-fast) ease;
}
@media (hover: hover) {
  .pill.link:hover {
    background: var(--sheet-tone);
  }
  .pill.solid:hover {
    background: var(--ink-hover);
  }
}

.words {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 40px 56px;
}
.prompts {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
/* Their words, on cards in their own portrait color, each with a big quotation mark. */
.prompt {
  position: relative;
  margin: 0;
  padding: 22px 64px 24px 24px;
  border-radius: 4px;
  background: var(--you-tint);
}
.quote {
  position: absolute;
  top: 6px;
  right: 18px;
  font-family: var(--font-wide);
  font-weight: 900;
  font-size: 88px;
  line-height: 1;
  color: var(--you);
  pointer-events: none;
}
.prompt figcaption {
  color: var(--text);
}
.prompt p {
  margin: 10px 0 0;
  font-family: var(--font-wide);
  font-weight: 800;
  font-stretch: 112%;
  font-size: 19px;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--ink);
  white-space: pre-line;
}
.prompt.lead p {
  font-size: clamp(22px, 3cqi, 28px);
  line-height: 1.1;
}
.side {
  display: flex;
  flex-direction: column;
  gap: 26px;
}
.side:empty {
  display: none;
}
.side-title {
  margin: 0 0 10px;
  color: var(--ink);
}
.favorites {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  align-items: center;
  gap: 8px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.favorite {
  display: contents;
}
.favorite-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--t);
  color: var(--ink);
  box-shadow: inset 0 0 0 1.5px var(--c);
}
.favorite-kind {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.favorite-answer {
  font-weight: 600;
  color: var(--ink);
  overflow-wrap: anywhere;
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
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--canvas);
  color: var(--ink);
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
  aspect-ratio: 4 / 3;
  padding: 0;
  overflow: hidden;
  border: none;
  border-radius: 4px;
  background: var(--band);
  scroll-snap-align: start;
  cursor: zoom-in;
}
.shot img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.shot-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 6px 8px;
  overflow: hidden;
  font-size: 12px;
  text-align: left;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  white-space: nowrap;
  text-overflow: ellipsis;
}
.end {
  margin: 8px 0 0;
  text-align: center;
  color: var(--muted);
}
.unavailable {
  margin: 0;
  padding: var(--space-6);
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
  border-radius: 4px;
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

@keyframes mask-rise {
  from {
    clip-path: inset(0 0 100% 0);
    transform: translateY(30%);
  }
  to {
    clip-path: inset(0);
    transform: none;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
}
@keyframes nudge {
  50% {
    transform: translateY(3px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .word-line,
  .callout-row,
  .cols > .col,
  .cue svg {
    animation: none;
  }
  .mini-bar,
  .sec {
    transition: none;
  }
}
</style>
