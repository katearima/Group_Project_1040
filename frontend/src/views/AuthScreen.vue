<script setup lang="ts">
import { BookOpen, BrainCircuit, HeartPulse, PenTool, Server, Sprout } from "lucide-vue-next";
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from "vue";
import { useSession } from "../state/session.ts";
import BrandMark from "../components/BrandMark.vue";
import Marquee from "../components/Marquee.vue";
import Ribbon from "../components/Ribbon.vue";
import Sticker from "../components/Sticker.vue";

const { state, register, signIn } = useSession();

const mode = ref<"sign-in" | "register">("sign-in");
const username = ref("");
const password = ref("");
/** A refusal that isn't about one field (wrong password, rate limit, server trouble). */
const error = ref<string | null>(null);
/** "That username is already taken": the server's answer, shown under the username. */
const taken = ref<string | null>(null);
const busy = ref(false);
/** Fields left (or submitted) at least once, so problems show after typing, not during it. */
const touched = reactive({ username: false, password: false });
const usernameEl = ref<HTMLInputElement | null>(null);
const passwordEl = ref<HTMLInputElement | null>(null);

/*
 * The server's rules (Authenticating): a username is 3 to 32 letters, numbers, underscores or
 * hyphens; a password is 8 to 128 characters. Checking them here lets each message name its field.
 * A user study participant typed their email as the username, and the one combined error made
 * them think their password was the problem.
 */
function usernameProblem(name: string): string | null {
  const value = name.trim();
  // An empty field is handled by the disabled button; only spaces would slip past it.
  if (value === "") return name.length > 0 ? "Enter a username. Spaces alone don't count." : null;
  if (value.includes("@")) return "That looks like an email. Your username is a short name others see, like lena_o, without @ or dots.";
  if (value.length > 0 && value.length < 3) return "Use at least 3 characters.";
  if (value.length > 32) return "Use at most 32 characters.";
  const bad = [...new Set(value.replace(/[A-Za-z0-9_-]/g, ""))];
  if (bad.length > 0) {
    const named = bad.map((char) => (char === " " ? "spaces" : `“${char}”`)).join(", ");
    return `Use only letters, numbers, underscores (_) and hyphens (-). Remove ${named}.`;
  }
  return null;
}
function passwordProblem(secret: string): string | null {
  if (secret.length > 0 && secret.length < 8) return "Use at least 8 characters.";
  if (secret.length > 128) return "Use at most 128 characters.";
  return null;
}

/** An @ is the mistake from the study, so it shows at once; other problems wait until you leave the field. */
const usernameError = computed(() => {
  const problem = usernameProblem(username.value);
  if (mode.value === "sign-in") {
    return problem && username.value.includes("@") ? "Sign in with your username, not your email. Usernames never contain @." : null;
  }
  if (problem && (touched.username || username.value.includes("@"))) return problem;
  return taken.value;
});
const passwordError = computed(() => (mode.value === "register" && touched.password ? passwordProblem(password.value) : null));

async function submit() {
  error.value = null;
  taken.value = null;
  touched.username = true;
  touched.password = true;
  if (usernameError.value) return usernameEl.value?.focus();
  if (passwordError.value) return passwordEl.value?.focus();
  busy.value = true;
  const refusal =
    mode.value === "register"
      ? await register(username.value.trim(), password.value)
      : await signIn(username.value.trim(), password.value);
  busy.value = false;
  if (!refusal) return;
  if (mode.value === "register" && refusal.error === "CONFLICT") {
    taken.value = refusal.message;
    usernameEl.value?.focus();
  } else error.value = refusal.message;
}

function setMode(next: "sign-in" | "register") {
  mode.value = next;
  error.value = null;
  taken.value = null;
  touched.username = false;
  touched.password = false;
}

/** Editing the username clears "already taken"; the server only knows once you try again. */
function onUsernameInput() {
  taken.value = null;
}

/*
 * The pairing illustration: kinds of founders on the left, kinds of builders on the right,
 * and one pair connecting at a time. These are illustrative roles, not real people.
 */
const FOUNDERS = [
  { title: "Climate founder", place: "MIT", icon: Sprout, tone: "green" },
  { title: "Edtech founder", place: "Harvard", icon: BookOpen, tone: "gold" },
  { title: "Health founder", place: "BU", icon: HeartPulse, tone: "rose" },
];
const BUILDERS = [
  { title: "Backend engineer", place: "Tufts", icon: Server, tone: "blue" },
  { title: "Product designer", place: "MIT", icon: PenTool, tone: "violet" },
  { title: "ML engineer", place: "Northeastern", icon: BrainCircuit, tone: "gold" },
];
const PAIRS: [number, number][] = [
  [0, 0],
  [1, 1],
  [2, 2],
  [0, 2],
];
const SCHOOLS = [
  { name: "MIT", logo: "https://upload.wikimedia.org/wikipedia/commons/b/b8/MIT_2023_red_logo.svg" },
  { name: "Harvard", logo: "https://upload.wikimedia.org/wikipedia/commons/0/0c/Harvard_University_shield.svg" },
  { name: "Boston University", logo: "https://upload.wikimedia.org/wikipedia/commons/3/31/Boston_University_wordmark.svg" },
  { name: "Tufts", logo: "https://upload.wikimedia.org/wikipedia/commons/1/12/Tufts_University_wordmark.svg" },
];
const MARQUEE_WORDS = ["MIT", "Harvard", "Boston University", "Tufts", "Northeastern", "Wellesley", "Founders", "Builders", "Show interest", "It's a match"];
const unavailableLogos = reactive(new Set<string>());

const pairing = ref<HTMLElement | null>(null);
const path = ref<SVGPathElement | null>(null);
const pathD = ref("");
const pill = ref({ x: 50, y: 50, on: false });
const lit = ref<{ f: number; b: number }>({ f: -1, b: -1 });
let step = 0;
let current: [number, number] = PAIRS[0];
let timer: ReturnType<typeof setInterval> | undefined;
let observer: ResizeObserver | undefined;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

function connect(advance: boolean) {
  const box = pairing.value;
  if (!box || !box.offsetWidth) return;
  if (advance) current = PAIRS[step++ % PAIRS.length];
  const [fi, bi] = current;
  const founders = box.querySelectorAll<HTMLElement>(".left .person");
  const builders = box.querySelectorAll<HTMLElement>(".right .person");
  const a = founders[fi].getBoundingClientRect();
  const b = builders[bi].getBoundingClientRect();
  const r = box.getBoundingClientRect();
  const x1 = ((a.right - r.left) / r.width) * 100;
  const y1 = ((a.top + a.height / 2 - r.top) / r.height) * 100;
  const x2 = ((b.left - r.left) / r.width) * 100;
  const y2 = ((b.top + b.height / 2 - r.top) / r.height) * 100;
  const mid = (x1 + x2) / 2;
  pathD.value = `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`;
  pill.value = { x: mid, y: (y1 + y2) / 2, on: !advance || reduce };
  lit.value = { f: fi, b: advance && !reduce ? -1 : bi };
  if (!advance || reduce) return;
  path.value?.animate([{ strokeDashoffset: 600 }, { strokeDashoffset: 0 }], {
    duration: 750,
    easing: "cubic-bezier(.2,.8,.2,1)",
    fill: "forwards",
  });
  setTimeout(() => {
    lit.value = { f: fi, b: bi };
    pill.value = { ...pill.value, on: true };
  }, 620);
}

onMounted(async () => {
  await nextTick();
  setTimeout(() => connect(true), 500);
  if (!reduce) timer = setInterval(() => connect(true), 2800);
  if (pairing.value) {
    observer = new ResizeObserver(() => connect(false));
    observer.observe(pairing.value);
  }
});
onUnmounted(() => {
  clearInterval(timer);
  observer?.disconnect();
});
</script>

<template>
  <div class="auth">
    <section class="art" aria-labelledby="art-title">
      <div class="art-header">
        <span class="brand"><BrandMark :size="40" /> MatchUP</span>
        <Sticker kind="rocket" tone="flame" :size="52" :rotate="14" :delay="0.9" />
      </div>

      <div ref="pairing" class="pairing" aria-hidden="true">
        <svg class="link" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path ref="path" :d="pathD" vector-effect="non-scaling-stroke" :style="reduce ? { strokeDashoffset: 0 } : undefined" />
        </svg>
        <div class="column left">
          <span class="column-label mono">Founders</span>
          <div v-for="(item, index) in FOUNDERS" :key="item.title" class="person" :class="{ lit: lit.f === index }">
            <span class="role-icon" :class="item.tone"><component :is="item.icon" :size="18" /></span>
            <span>{{ item.title }}<small>{{ item.place }}</small></span>
          </div>
        </div>
        <div class="column right">
          <span class="column-label mono">Builders</span>
          <div v-for="(item, index) in BUILDERS" :key="item.title" class="person" :class="{ lit: lit.b === index }">
            <span class="role-icon" :class="item.tone"><component :is="item.icon" :size="18" /></span>
            <span>{{ item.title }}<small>{{ item.place }}</small></span>
          </div>
        </div>
        <span class="match" :class="{ on: pill.on }" :style="{ left: `${pill.x}%`, top: `${pill.y}%` }">Match</span>
      </div>

      <div class="copy">
        <h1 id="art-title">Build with people who fit.</h1>
        <p>Founders and builders from MIT, Harvard, BU, Tufts and nearby schools, ranked by how well you'd work together.</p>
      </div>

      <ul class="school-logos" aria-label="Universities">
        <li v-for="school in SCHOOLS" :key="school.name">
          <span v-if="unavailableLogos.has(school.name)">{{ school.name }}</span>
          <img v-else :src="school.logo" :alt="school.name" referrerpolicy="no-referrer" @error="unavailableLogos.add(school.name)" />
        </li>
      </ul>

      <div class="art-footer">
        <div class="ribbon-strip" aria-hidden="true"><Ribbon /></div>
        <Marquee :words="MARQUEE_WORDS" />
      </div>
    </section>

    <main class="form-side">
      <form class="form" @submit.prevent="submit">
        <div class="switcher" role="group" aria-label="Account">
          <button type="button" :aria-pressed="mode === 'sign-in'" @click="setMode('sign-in')">Sign in</button>
          <button type="button" :aria-pressed="mode === 'register'" @click="setMode('register')">Create account</button>
        </div>
        <div>
          <h2>{{ mode === "sign-in" ? "Welcome back" : "Create your account" }}</h2>
          <p class="sub">{{ mode === "sign-in" ? "Sign in with your username to see who's in your queue." : "Pick a username and a password. No email needed." }}</p>
        </div>
        <p v-if="state.notice" class="alert info" role="status">{{ state.notice }}</p>
        <div class="field">
          <label for="username">Username</label>
          <input
            id="username"
            ref="usernameEl"
            v-model="username"
            type="text"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            :placeholder="mode === 'register' ? 'e.g. lena_o' : ''"
            :aria-invalid="usernameError ? 'true' : undefined"
            :aria-describedby="[mode === 'register' ? 'username-hint' : '', usernameError ? 'username-error' : ''].filter(Boolean).join(' ') || undefined"
            required
            @input="onUsernameInput"
            @blur="touched.username = true"
          />
          <span v-if="mode === 'register'" id="username-hint" class="hint">Not your email. A short name others will see: 3 to 32 letters, numbers, underscores or hyphens.</span>
          <span v-if="usernameError" id="username-error" class="field-error" role="alert">{{ usernameError }}</span>
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input
            id="password"
            ref="passwordEl"
            v-model="password"
            type="password"
            :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
            :aria-invalid="passwordError ? 'true' : undefined"
            :aria-describedby="[mode === 'register' ? 'password-hint' : '', passwordError ? 'password-error' : ''].filter(Boolean).join(' ') || undefined"
            required
            @blur="touched.password = true"
          />
          <span v-if="mode === 'register'" id="password-hint" class="hint">At least 8 characters. Any letters, numbers or symbols.</span>
          <span v-if="passwordError" id="password-error" class="field-error" role="alert">{{ passwordError }}</span>
        </div>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <button class="btn large block" type="submit" :disabled="busy || !username || !password" :aria-busy="busy">
          {{ busy ? "One moment…" : mode === "sign-in" ? "Sign in" : "Create account" }}
        </button>
      </form>
    </main>
  </div>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(360px, 1fr);
  gap: 14px;
  padding: 14px;
}
.art {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-10) var(--space-10) 0;
  border-radius: 28px;
  background: var(--band);
  overflow: hidden;
}
.art-header {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 32px;
  padding-right: 56px;
}
.art-header :deep(.sticker) {
  right: 0;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-weight: 600;
  font-size: 15px;
  letter-spacing: -0.01em;
  color: var(--ink);
}
.pairing {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 182px));
  justify-content: space-between;
  column-gap: 46px;
  width: 100%;
  max-width: 480px;
  margin-top: var(--space-4);
}
.link {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.link path {
  fill: none;
  stroke: var(--ink);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-dasharray: 600;
  stroke-dashoffset: 600;
}
.column {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.column-label {
  color: var(--muted);
  margin-bottom: 2px;
}
.person {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 7px 14px 7px 7px;
  border-radius: var(--radius-pill);
  background: var(--canvas);
  box-shadow: var(--shadow-card);
  font-weight: 500;
  font-size: 13px;
  color: var(--ink);
  transition:
    transform 0.35s var(--ease-out),
    box-shadow 0.35s;
}
.person small {
  display: block;
  color: var(--muted);
  font-weight: 400;
  font-size: 11.5px;
  line-height: 1.2;
}
.role-icon {
  display: grid;
  flex: 0 0 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
}
.role-icon.green { background: #dcf0e4; color: #216641; }
.role-icon.gold { background: #fff0c3; color: #755006; }
.role-icon.rose { background: #fbe2e5; color: #a12c4d; }
.role-icon.blue { background: #e0ebff; color: #264f9f; }
.role-icon.violet { background: #efe3fa; color: #673495; }
.person.lit {
  transform: translateY(-2px) scale(1.03);
  box-shadow: var(--shadow-lift);
}
.match {
  position: absolute;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: var(--on-ink);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.6);
  transition:
    transform 0.45s var(--ease-spring),
    opacity 0.25s;
}
.match.on {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}
.copy h1 {
  max-width: 13ch;
  margin-bottom: var(--space-4);
  font-size: var(--text-hero);
  font-weight: 500;
  line-height: 1.02;
}
.copy p {
  max-width: 44ch;
  margin: 0;
  color: var(--text);
  font-size: 1.0625rem;
  font-weight: 500;
}
.school-logos {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.school-logos li {
  display: grid;
  width: 84px;
  height: 46px;
  place-items: center;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: #fff;
}
.school-logos img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: 100%;
  height: 28px;
  object-fit: contain;
}
.school-logos span {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
}
.art-footer {
  margin: auto calc(-1 * var(--space-10)) 0;
}
.ribbon-strip {
  position: relative;
  height: clamp(48px, 6vw, 84px);
  overflow: hidden;
}
.ribbon-strip :deep(.ribbon) {
  top: 50%;
  transform: translateY(-72%);
}

.form-side {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-8);
}
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
  max-width: 360px;
}
.form h2 {
  margin: var(--space-2) 0 var(--space-1);
  font-size: 2rem;
}
.sub {
  margin: 0;
  color: var(--muted);
}
.switcher {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: var(--band);
}
.switcher button {
  padding: 8px var(--space-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font-weight: 500;
  font-size: var(--text-sm);
  color: var(--muted);
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease,
    box-shadow var(--dur-fast) ease;
}
.switcher button[aria-pressed="true"] {
  background: var(--canvas);
  color: var(--ink);
  box-shadow: var(--shadow-card);
}

@media (max-width: 920px) {
  .auth {
    grid-template-columns: 1fr;
    gap: 6px;
    padding: 10px;
  }
  .art {
    padding: var(--space-6) var(--space-6) 0;
    gap: var(--space-4);
  }
  .pairing {
    margin-top: 0;
    order: 1;
  }
  .art :deep(.sticker) {
    width: 40px !important;
    height: 40px !important;
  }
  .art-footer {
    margin: auto calc(-1 * var(--space-6)) 0;
    order: 2;
  }
  .copy h1 {
    font-size: 2.25rem;
  }
  .form-side {
    padding: var(--space-6) var(--space-4) var(--space-10);
    align-items: flex-start;
  }
}
@media (max-width: 440px) {
  .art {
    padding-inline: var(--space-5);
  }
  .art-footer {
    margin-inline: calc(-1 * var(--space-5));
  }
  .pairing {
    column-gap: 40px;
  }
  .person {
    gap: 5px;
    min-height: 52px;
    padding: 5px;
    font-size: 11px;
    line-height: 1.2;
  }
  .person small {
    margin-top: 2px;
    font-size: 10px;
  }
  .role-icon {
    flex-basis: 22px;
    height: 22px;
  }
  .role-icon svg {
    width: 14px;
    height: 14px;
  }
  .match {
    padding: 4px 6px;
    font-size: 10px;
  }
  .school-logos {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 66px));
    gap: 6px;
  }
  .school-logos li {
    width: auto;
    padding-inline: 5px;
  }
}
</style>
