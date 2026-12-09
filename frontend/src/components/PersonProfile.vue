<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ArrowDown, Check, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Github, Globe, Linkedin, Users, X } from "lucide-vue-next";
import { COMMITMENTS, COMPENSATIONS, PROMPTS, STAGES, START_TIMES, WORK_MODES } from "../../../src/concepts/prompts.ts";
import { INTERESTS, SKILLS, hoursRange } from "../../../src/concepts/skills.ts";
import { PORTRAIT_PALETTE, defaultPortrait, tintOf } from "../../../src/concepts/portraits.ts";
import { portraitOf } from "../state/portraits.ts";
import { matchReasons } from "../../../src/concepts/reasons.ts";
import { useMe } from "../state/me.ts";
import { favoriteIcon, favoriteLabel } from "../state/favorites.ts";
import { useSession } from "../state/session.ts";
import { galleryOf, introductionOf, loadGallery, loadIntroduction, loadSlides, slidesOf } from "../state/extras.ts";
import type { ProfileState } from "../state/profiles.ts";
import { percent } from "../state/format.ts";
import Avatar from "./Avatar.vue";

/**
 * One person's profile as a portfolio sheet: three columns (portrait with the fit under it,
 * their introduction under their name, what they need and when they're free), a torn band with what they're building, the pitch, their words
 * and the rest. Once the name scrolls away a slim bar with the name, fit and a progress line
 * pins to the top, and later sections slide in as they come into view. The columns follow
 * the profile's own width (container queries), so a narrow sheet on a wide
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
/** The name heading: the slim bar appears once it has scrolled out of view. */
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
/** "Lena O.": the name heading next to the portrait, and the slim bar. */
const shortLabel = computed(() => (initial.value ? `${firstName.value} ${initial.value}` : firstName.value));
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
const hasPitchFacts = computed(() => !!intro.value?.deckLink);
/** The roles a founder is hiring for, shown first under Looking for. */
const rolesOpen = computed(() => (isFounder.value ? (intro.value?.rolesOpen ?? []) : []));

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

/** Problem, solution, traction and the rest of the pitch start folded under "Read more", per person. */
const pitchOpen = ref(false);
/** Whether Availability shows its extra rows (Starts, Commitment, Works, Pay, Stage). */
const availabilityOpen = ref(false);
watch(
  () => props.user,
  () => {
    pitchOpen.value = false;
    availabilityOpen.value = false;
  },
);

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

/** A role's trailing person word: "Mobile developer" is about Mobile. */
const ROLE_WORD = /\s+(engineer|developer|dev|designer|scientist|researcher|analyst|lead|manager|specialist|advisor|expert)$/i;
/** The skills a role names, as catalogue keys: "Backend developer" covers Backend development. */
function roleSkillKeys(role: string): Set<string> {
  const stem = role.trim().replace(ROLE_WORD, "").trim();
  if (!stem || stem === role.trim()) return new Set([SKILLS.canonical(role)]);
  const forms = [stem, `${stem} development`, `${stem} engineering`, `${stem} design`, `${stem} science`, `${stem} research`, `${stem} systems`];
  return new Set(forms.map((form) => SKILLS.canonical(form)));
}
/**
 * Looking for: the roles a founder is hiring for, then the needed skills no role already names.
 * A role that covers a needed skill keeps the person version and takes over its fit with you.
 */
const lookingFor = computed(() => {
  const used = new Set<string>();
  const roles = rolesOpen.value.map((role) => {
    const keys = roleSkillKeys(role);
    const need = needs.value.find((each) => !used.has(each.skill) && keys.has(SKILLS.canonical(each.skill)));
    if (need) used.add(need.skill);
    return { role, fit: need?.fit ?? ("" as const) };
  });
  return { roles, skills: needs.value.filter((need) => !used.has(need.skill)) };
});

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

/** "Team of N" sits between the title and the one-liner in a founder's pitch band. */
const teamInBand = computed(() => isFounder.value && (intro.value?.teamSize ?? 0) > 0);
/** Shown in place of a missing one-liner. Only the founder can see it: a profile can't be published without one. */
const PITCH_PLACEHOLDER = "One-liner pitch for your startup, add this before publishing!";
/**
 * The torn band: a founder's one-liner (with "Read more" for the rest of the pitch), or the areas a
 * builder wants to work in.
 */
const band = computed(() => {
  if (!p.value) return null;
  if (isFounder.value) {
    const pitch = p.value.startupPitch?.trim() ?? "";
    const text = pitch || PITCH_PLACEHOLDER;
    // The placeholder is set in the smaller sentence-case style, so it reads as a prompt.
    return { label: `${firstName.value}'s pitch`, text, long: !pitch || text.length > 70, placeholder: !pitch };
  }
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
/** Availability always shows these rows; the others open under "See more". */
const AVAILABILITY_MAIN = new Set(["Based", "Languages", "Hours"]);
const availabilityMain = computed(() => availability.value.filter((fact) => AVAILABILITY_MAIN.has(fact.k)));
const availabilityMore = computed(() => availability.value.filter((fact) => !AVAILABILITY_MAIN.has(fact.k)));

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
/** Whether the name heading's lower half has moved above `top` (the top bar, or the sheet's own top). */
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
    <div ref="scroller" class="scroll" :class="{ 'pitch-first': isFounder && band }" @scroll.passive="!flow && onScroll()">
      <!-- Pins to the top once the name has scrolled away; it takes no room of its own. -->
      <div class="mini" aria-hidden="true">
        <div class="mini-bar">
          <Avatar :username="user" :size="32" />
          <span class="mini-name">{{ shortLabel }}</span>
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
        <section class="cols">
          <div class="col frame-col">
            <div class="frame">
              <Avatar :username="user" :size="240" class="frame-avatar" />
              <span class="handle tl"></span><span class="handle tr"></span><span class="handle bl"></span><span class="handle br"></span>
              <span class="handle tc"></span><span class="handle bc"></span>
            </div>
            <div v-if="score !== undefined || interested" class="callout-row">
              <div v-if="score !== undefined" class="callout">
                <p class="fit-tag">
                  <span class="fit-num">
                    <span class="fit-value">{{ shown }}%<svg class="fit-arrow" viewBox="35 12 20 38" aria-hidden="true">
                        <!-- The up arrow from the MatchUP logo (src/assets/brand-mark.svg). -->
                        <path d="M45 47 V15 M38 22 L45 15 L52 22" />
                      </svg></span>
                    <span class="fit-word">fit</span>
                  </span>
                </p>
              </div>
              <p v-if="interested" class="interested wide-label">Interested in you</p>
            </div>
          </div>

          <div class="col">
            <h2 ref="nameEl" class="sheet-title big name">
              {{ shortLabel }}<span v-if="intro?.pronouns" class="name-pronouns">{{ intro.pronouns }}</span>
            </h2>
            <div class="studies">
              <p v-if="p.major" class="strong">{{ p.major }}</p>
              <p class="soft">{{ p.university }}, class of {{ p.graduationYear }}</p>
            </div>
            <ul v-if="experience.length > 1" class="built">
              <li v-for="(line, index) in experience" :key="index">{{ line }}</li>
            </ul>
            <p v-else-if="experience.length === 1" class="prose">{{ experience[0] }}</p>
            <p v-else class="muted">{{ firstName }} hasn't added {{ isFounder ? "their background" : "what they've built" }} yet.</p>
            <!-- Role as colored chips, one per role: Founder in yellow-orange, Builder in violet. -->
            <div class="pills role-pills">
              <span v-if="p.role !== 'BUILDER'" class="pill tinted" :style="{ '--t': 'var(--chip-founder-tint)', '--c': 'var(--chip-founder)' }">
                <span class="swatch" aria-hidden="true"></span>Founder
              </span>
              <span v-if="p.role !== 'FOUNDER'" class="pill tinted" :style="{ '--t': 'var(--chip-builder-tint)', '--c': 'var(--chip-builder)' }">
                <span class="swatch" aria-hidden="true"></span>Builder
              </span>
            </div>
            <ul v-if="reasons.length" class="reasons" aria-label="Why you match">
              <li v-for="reason in reasons" :key="reason" class="reason">{{ reason }}</li>
            </ul>
          </div>

          <div class="col col-side">
            <template v-if="isFounder && (needs.length || rolesOpen.length)">
              <h3 class="sheet-title">Looking for</h3>
              <ul v-if="lookingFor.roles.length" class="rows roles-open" aria-label="Roles they're hiring for">
                <li v-for="row in lookingFor.roles" :key="row.role" class="row-item" :class="row.fit && ['match', row.fit]">
                  <Users :size="15" aria-hidden="true" class="role-icon" />
                  <span class="row-text">{{ row.role }}</span>
                  <span v-if="row.fit" class="row-tag">{{ NEED_TAG[row.fit] }}</span>
                </li>
              </ul>
              <ul v-if="lookingFor.skills.length" class="rows">
                <li v-for="need in lookingFor.skills" :key="need.skill" class="row-item" :class="need.fit && ['match', need.fit]">
                  <span class="dot" aria-hidden="true"><Check v-if="need.fit === 'have'" :size="11" /></span>
                  <span class="row-text">{{ need.skill }}</span>
                  <span v-if="need.fit" class="row-tag">{{ NEED_TAG[need.fit] }}</span>
                </li>
              </ul>
              <!-- Only when you have something to show for it: no note at all when none of these are yours. -->
              <p v-if="viewerSkills && (needsYouHave || needsRelated)" class="note">
                {{
                  needsYouHave
                    ? `You have ${needsYouHave} of the ${needs.length}.`
                    : `You have something related to ${needsRelated} of the ${needs.length}.`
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
            <!-- One list, so the extra rows line up with the first three. -->
            <dl :id="`availability-${user}`" class="facts">
              <template v-for="fact in availabilityMain" :key="fact.k">
                <dt>{{ fact.k }}</dt>
                <dd>{{ fact.v }}</dd>
              </template>
              <template v-for="fact in availabilityMore" :key="fact.k">
                <dt v-show="availabilityOpen">{{ fact.k }}</dt>
                <dd v-show="availabilityOpen">{{ fact.v }}</dd>
              </template>
            </dl>
            <template v-if="availabilityMore.length">
              <button
                type="button"
                class="see-more"
                :aria-expanded="availabilityOpen"
                :aria-controls="`availability-${user}`"
                @click="availabilityOpen = !availabilityOpen"
              >
                {{ availabilityOpen ? "See less" : "See more" }}
                <ChevronDown :size="14" aria-hidden="true" class="read-more-chevron" :class="{ open: availabilityOpen }" />
              </button>
            </template>
          </div>
        </section>

        <section v-if="band" class="band" :class="{ long: band.long }">
          <div class="band-inner">
            <div class="band-text">
              <p class="wide-label band-label" :class="{ pitch: isFounder }">{{ band.label }}</p>
              <p v-if="teamInBand" class="band-team wide-label">
                <Users :size="14" aria-hidden="true" /> Team of {{ intro!.teamSize }}
              </p>
              <p class="band-big" :class="{ placeholder: band.placeholder, pitch: isFounder }">{{ band.text }}</p>
              <div v-if="isFounder && pitchAnswers.length" class="band-actions">
                <button
                  v-if="isFounder && pitchAnswers.length"
                  type="button"
                  class="read-more wide-label"
                  :aria-expanded="pitchOpen"
                  :aria-controls="`pitch-more-${user}`"
                  @click="pitchOpen = !pitchOpen"
                >
                  {{ pitchOpen ? "Show less" : "Read more" }}
                  <ChevronDown :size="15" aria-hidden="true" class="read-more-chevron" :class="{ open: pitchOpen }" />
                </button>
              </div>
              <dl v-if="isFounder && pitchAnswers.length" v-show="pitchOpen" :id="`pitch-more-${user}`" class="answers">
                <div v-for="answer in pitchAnswers" :key="answer.label">
                  <dt class="wide-label">{{ answer.label }}</dt>
                  <dd>{{ answer.text }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <div class="body">
          <section v-if="isFounder && (slides.length || hasPitchFacts)" class="sec">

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


            <div v-if="intro && hasPitchFacts" class="pitch-facts">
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
          <!-- Invisible: once it nears the view, the gallery photos load (see the watch on `details`). -->
          <div ref="details" class="end-marker" aria-hidden="true"></div>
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
/*
 * In the page's flow (Discover, the preview) the profile is a card: a light, see-through white with
 * the page's backdrop shape faintly behind it. `overflow: clip` keeps the round corners without
 * becoming a scroll box, so the slim bar still pins.
 */
.person.flow {
  border-radius: var(--radius-card);
  background: var(--card-glass);
  box-shadow: var(--shadow-card);
  overflow: clip;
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
  font-weight: 500;
  font-stretch: 100%;
  font-size: 12px;
  line-height: 1.35;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

/* The slim bar: no room of its own, it fades in once the name has scrolled away. */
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
  font-weight: 500;
  font-stretch: 100%;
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
  font-weight: 500;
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

/* The loading and unavailable states. */
.hero {
  padding: 28px var(--pad) 36px;
}
/* Under the portrait, as wide as its frame. */
.callout-row {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  margin-top: 14px;
  /* The fit number is sized from this width (cqi below). */
  container-type: inline-size;
  animation: rise 0.6s var(--ease-out) 0.2s both;
}
.callout {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  color: var(--sheet-line);
}
.fit-tag {
  display: flex;
  flex: 1;
  align-items: stretch;
  min-width: 0;
  margin: 0;
  border: 1.5px solid var(--sheet-line);
  background: var(--canvas);
  line-height: 1;
}
/* "75% fit": the number large with the word beside it. The reasons are listed beside the portrait. */
.fit-num {
  flex: 1;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  padding: 12px 8px 10px;
  background: var(--sheet-tone);
  color: var(--ink);
  font-family: var(--font-wide);
  font-weight: 600;
  font-stretch: 100%;
  font-size: clamp(28px, 18cqi, 52px);
  line-height: 0.9;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
}
.fit-word {
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.fit-value {
  display: inline-flex;
  align-items: center;
  gap: 0.12em;
}
/* The logo's orange up arrow, as tall as the number. */
.fit-arrow {
  flex: none;
  width: auto;
  height: 0.78em;
  fill: none;
  stroke: var(--spark-flame);
  stroke-width: 5.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
/* Wider profiles: the fit is a small 4:3 box, centered under the portrait, number over "fit". */
@container person (min-width: 561px) {
  .callout {
    justify-content: center;
  }
  .fit-tag {
    flex: none;
    width: 38%;
    aspect-ratio: 4 / 3;
  }
  .fit-num {
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 4px;
    font-size: clamp(18px, 9cqi, 26px);
  }
}
.interested {
  margin: 0;
  text-align: center;
  padding: 7px 12px;
  border: 1px solid var(--match-line);
  background: var(--match-tint);
  color: var(--match-ink);
}

/* Three columns: the portrait, the name and introduction, then needs and availability. */
.cols {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 5fr) minmax(0, 4fr);
  gap: 40px;
  align-items: start;
  padding: 44px var(--pad) 64px;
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
  /*
   * Phones, founders: the pitch band comes right after the introduction, before Looking for and
   * Availability. The columns dissolve into the scroll area's own column so the band can sit
   * between them; each keeps the page padding itself.
   */
  .pitch-first {
    display: flex;
    flex-direction: column;
  }
  .pitch-first .cols {
    display: contents;
  }
  .pitch-first .cols > .col {
    padding: 0 var(--pad);
  }
  .pitch-first .frame-col {
    order: 1;
    padding-top: 44px;
  }
  .pitch-first .cols > .col:not(.frame-col, .col-side) {
    order: 2;
    margin: 32px 0 40px;
  }
  .pitch-first .band {
    order: 3;
  }
  .pitch-first .col-side {
    order: 4;
    margin-top: 40px;
  }
  .pitch-first .body {
    order: 5;
  }
  .cols {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
    padding-bottom: 48px;
  }
  /* Phones: the fit is a square beside the portrait, its bottom edge level with the frame's. */
  .frame-col {
    grid-row: auto;
    display: grid;
    grid-template-columns: min(200px, 60%) min(88px, 26%);
    align-items: end;
    gap: 14px;
  }
  .callout-row {
    margin-top: 0;
  }
  .callout,
  .fit-tag {
    width: 100%;
  }
  .fit-tag {
    aspect-ratio: 1;
  }
  .fit-num {
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: clamp(22px, 30cqi, 30px);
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
  font-weight: 600;
  font-stretch: 100%;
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
/* The person's name, where the column's heading would be; long names wrap rather than overflow. */
.sheet-title.name {
  overflow-wrap: anywhere;
}
/* Pronouns beside the name: small, in the body type, as written. */
.name-pronouns {
  margin-left: 0.5em;
  font-family: var(--font-body);
  font-weight: 400;
  font-stretch: normal;
  font-size: 15px;
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
  color: var(--muted);
}
/* Major, university and class, right under the name, before what they've built. */
.studies {
  margin: 14px 0 16px;
}
.role-pills {
  margin-top: 14px;
}
.studies p {
  margin: 0;
}
.col > .sheet-title:first-child {
  margin-top: 0;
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
/* Roles they're hiring for sit above the skills they need. */
.roles-open {
  margin-bottom: 6px;
}
.role-icon {
  flex: none;
  color: var(--sheet-line);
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
/* "Lena's pitch": a section title, the size of the other titles on the page. */
.band-label {
  margin: 0 0 16px;
  font-weight: 600;
  font-size: clamp(24px, 3cqi, 32px);
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--ink);
}
.band-big {
  margin: 0;
  font-family: var(--font-wide);
  font-weight: 400;
  font-stretch: 100%;
  font-size: clamp(26px, 4.6cqi, 60px);
  line-height: 0.92;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  color: var(--ink);
  overflow-wrap: anywhere;
}
/* A founder's title and one-liner are centered, the one-liner inset from the band's edges. */
.band-label.pitch {
  text-align: center;
}
.band-big.pitch {
  padding: 0 clamp(12px, 6cqi, 64px);
  text-align: center;
}
/* A missing one-liner (only its founder sees this): the prompt in place of the pitch, muted. */
.band-big.placeholder {
  color: var(--muted);
}
.band.long .band-big {
  font-size: clamp(19px, 2.6cqi, 32px);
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
/* Opens the rest of the pitch (problem, solution, traction…). */
/* Only founders have this row (Read more); centered under the centered pitch. */
.band-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}
/* "Team of N": plain text in the label style, no box, between the title and the one-liner. */
.band-team {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: -6px 0 16px;
  color: var(--muted);
}
/* A quiet text link, not a boxed button: the extra rows are secondary. */
.see-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: var(--hit);
  margin-top: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.see-more:hover {
  color: var(--ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.read-more {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: var(--hit);
  padding: 0 14px;
  border: 1.5px solid var(--ink);
  background: var(--canvas);
  color: var(--ink);
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.read-more:hover {
  background: var(--state-hover);
}
.read-more-chevron {
  transition: transform var(--dur-fast) var(--ease-out);
}
.read-more-chevron.open {
  transform: rotate(180deg);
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
  font-weight: 600;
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
  font-weight: 500;
  font-stretch: 100%;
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
.end-marker {
  height: 1px;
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
