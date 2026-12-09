<script setup lang="ts">
import { computed } from "vue";
import { Check, Hammer, Lightbulb } from "lucide-vue-next";
import type { ProfileData } from "./ProfileForm.vue";

/**
 * Two toggle buttons, Founder and Builder; selecting both means BOTH. At least one stays selected.
 * Used at sign-up and on the Role subpage.
 */
withDefaults(defineProps<{ name: string; disabled?: boolean; hint?: boolean }>(), { hint: true });
const role = defineModel<ProfileData["role"]>({ required: true });

type Side = "FOUNDER" | "BUILDER";
const OPTIONS = [
  { value: "FOUNDER", label: "Founder", note: "I have a startup idea and need teammates", icon: Lightbulb },
  { value: "BUILDER", label: "Builder", note: "I want to join someone's startup", icon: Hammer },
] as const;

const selected = (side: Side) => role.value === side || role.value === "BOTH";

function toggle(side: Side) {
  const other: Side = side === "FOUNDER" ? "BUILDER" : "FOUNDER";
  if (selected(side)) {
    // Never leave nothing selected: turning one off keeps the other.
    if (selected(other)) role.value = other;
  } else role.value = selected(other) ? "BOTH" : side;
}

const summary = computed(() =>
  role.value === "BOTH"
    ? "Both selected: you'll meet founders and builders."
    : role.value === "FOUNDER"
      ? "Founder only. Also select Builder if you're open to joining someone else's startup."
      : "Builder only. Also select Founder if you have an idea of your own.",
);
</script>

<template>
  <div class="picker">
    <div class="roles" role="group" :aria-label="`${name}: founder, builder, or both`">
      <button
        v-for="option in OPTIONS"
        :key="option.value"
        type="button"
        class="role-btn"
        :class="[option.value.toLowerCase(), { on: selected(option.value) }]"
        :aria-pressed="selected(option.value)"
        :disabled="disabled"
        @click="toggle(option.value)"
      >
        <span class="badge" aria-hidden="true"><component :is="option.icon" :size="20" /></span>
        <span class="text">
          <span class="role-name">{{ option.label }}</span>
          <small>{{ option.note }}</small>
        </span>
        <span class="tick" aria-hidden="true"><Check v-if="selected(option.value)" :size="14" :stroke-width="3" /></span>
      </button>
    </div>
    <p v-if="hint" class="summary" :class="{ both: role === 'BOTH' }" aria-live="polite">{{ summary }}</p>
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.roles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}
@media (max-width: 600px) {
  .roles {
    grid-template-columns: 1fr;
  }
}
.founder {
  --accent: var(--role-founder);
  --accent-tint: var(--role-founder-tint);
}
.builder {
  --accent: var(--role-builder);
  --accent-tint: var(--role-builder-tint);
}
.role-btn {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--hit);
  padding: var(--space-4);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--canvas);
  box-shadow: inset 0 0 0 1px var(--line-strong);
  color: var(--ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background var(--dur-fast) ease,
    box-shadow var(--dur-fast) ease,
    transform 0.25s var(--ease-spring);
}
.role-btn:hover {
  background: var(--accent-tint);
}
.role-btn.on {
  background: var(--accent-tint);
  box-shadow:
    inset 0 0 0 2px var(--accent),
    var(--shadow-card);
  transform: translateY(-2px);
}
.role-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
.role-btn:disabled {
  cursor: progress;
}
/* The role's icon on a round badge: a tint while off, the full color while selected. */
.badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-pill);
  background: var(--accent-tint);
  color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
  transition:
    background var(--dur-fast) ease,
    color var(--dur-fast) ease;
}
.role-btn.on .badge {
  background: var(--accent);
  color: var(--on-ink);
  box-shadow: none;
}
.text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.role-name {
  font-weight: 600;
}
.role-btn small {
  color: var(--muted);
  font-size: var(--text-xs);
}
/* A checkbox-style mark, so the selected state never relies on color alone. */
.tick {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--canvas);
  box-shadow: inset 0 0 0 1.5px var(--line-strong);
}
.role-btn.on .tick {
  background: var(--accent);
  color: var(--on-ink);
  box-shadow: none;
}
.summary {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-sm);
}
/* Both selected: a small two-color mark before the line, one dot per role. */
.summary.both::before {
  content: "";
  display: inline-block;
  width: 18px;
  height: 10px;
  margin-right: var(--space-2);
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, var(--role-founder) 50%, var(--role-builder) 50%);
  vertical-align: 0;
}
@media (prefers-reduced-motion: reduce) {
  .role-btn,
  .badge {
    transition: none;
  }
  .role-btn.on {
    transform: none;
  }
}
</style>
