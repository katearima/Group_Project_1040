<script setup lang="ts">
import { computed } from "vue";
import { Eye, EyeOff, MessageCircle, Search } from "lucide-vue-next";
import { type MissingItem, listInWords } from "../../state/publishing.ts";
import { useVisibility } from "../../state/visibility.ts";
import type { Mine } from "./sections.ts";

/**
 * Who can see your profile, in one place on the Profile menu (a user study finding: people looked
 * for visibility among the settings and could only hide their profile from the Overview).
 */
const props = defineProps<{ mine: Mine; missing: MissingItem[] }>();
const emit = defineEmits<{ changed: []; fix: [item: MissingItem] }>();

const { working, error, publish, hide } = useVisibility(() => emit("changed"));

const status = computed(() =>
  props.mine.visible
    ? { tone: "good", label: "Visible in Discover", text: "People who match you can find your profile and show interest." }
    : props.missing.length
      ? { tone: "warn", label: "Draft, not visible yet", text: `Before others can see it, add ${listInWords(props.missing)}.` }
      : { tone: "warn", label: "Hidden", text: "Nobody new sees your profile in Discover until you publish it." },
);
</script>

<template>
  <div class="stack">
    <div class="status" :class="status.tone">
      <component :is="mine.visible ? Eye : EyeOff" :size="22" aria-hidden="true" />
      <div>
        <strong>{{ status.label }}</strong>
        <p>{{ status.text }}</p>
      </div>
    </div>

    <ul class="facts">
      <li>
        <Search :size="16" aria-hidden="true" />
        <span><strong>Discover:</strong> {{ mine.visible ? "you appear in other people's queues." : "you don't appear in anyone's queue." }}</span>
      </li>
      <li>
        <MessageCircle :size="16" aria-hidden="true" />
        <span><strong>Your matches</strong> can always see your profile and keep chatting with you, even while it's hidden.</span>
      </li>
    </ul>

    <div v-if="!mine.visible && missing.length" class="todo">
      <button v-for="item in missing" :key="item.field" type="button" class="btn quiet small" @click="emit('fix', item)">
        Add {{ item.label.replace(/^(a|at least one) /, "") }}
      </button>
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>

    <div class="row">
      <button
        v-if="mine.visible"
        class="btn quiet"
        type="button"
        :disabled="working !== null"
        :aria-busy="working === 'hide'"
        @click="hide"
      >
        <EyeOff :size="15" aria-hidden="true" /> {{ working === "hide" ? "Hiding…" : "Hide my profile" }}
      </button>
      <button
        v-else
        class="btn"
        type="button"
        :disabled="working !== null || missing.length > 0"
        :aria-busy="working === 'publish'"
        @click="publish"
      >
        <Eye :size="15" aria-hidden="true" /> {{ working === "publish" ? "Publishing…" : "Publish profile" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.status {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-md);
}
.status.good {
  background: var(--success-tint);
  color: var(--success);
}
.status.warn {
  background: var(--notice-tint);
  color: var(--notice);
}
.status svg {
  flex: none;
  margin-top: 2px;
}
.status strong {
  display: block;
  color: var(--ink);
}
.status p {
  margin: 2px 0 0;
  color: var(--text);
}
.facts {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--text);
}
.facts li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}
.facts svg {
  flex: none;
  margin-top: 3px;
  color: var(--muted);
}
.todo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
