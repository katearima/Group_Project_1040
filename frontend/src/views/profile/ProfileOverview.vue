<script setup lang="ts">
import { ref, watch } from "vue";
import { ChevronRight, EyeOff } from "lucide-vue-next";
import { api } from "../../api/client.ts";
import { call, useSession } from "../../state/session.ts";
import { useNav } from "../../state/nav.ts";
import { useToast } from "../../state/toast.ts";
import { ROLE_LABEL } from "../../state/profiles.ts";
import { type MissingItem, hasEverPublished, listInWords, markPublished, publishToastMessage } from "../../state/publishing.ts";
import Sticker from "../../components/Sticker.vue";
import type { Mine, Section } from "./sections.ts";

const props = defineProps<{ mine: Mine; missing: MissingItem[]; sections: Section[] }>();
const emit = defineEmits<{ changed: []; fix: [item: MissingItem] }>();

const { go } = useNav();
const { show } = useToast();
const { state } = useSession();
const busy = ref(false);
const publishError = ref<string | null>(null);

watch(
  () => [state.username, props.mine.visible] as const,
  ([username, visible]) => {
    if (visible) markPublished(username);
  },
  { immediate: true },
);

async function publish() {
  publishError.value = null;
  const firstPublish = !hasEverPublished(state.username);
  busy.value = true;
  const result = await call("/profiles/publish", (session) => api.profiles.publish({ session }));
  busy.value = false;
  if (result.ok) {
    markPublished(state.username);
    show(publishToastMessage(firstPublish));
    emit("changed");
    if (firstPublish) go("discover");
  } else publishError.value = result.message;
}

/** Takes the profile out of Discover; existing matches can still view it. */
async function hide() {
  publishError.value = null;
  busy.value = true;
  const result = await call("/profiles/hide", (session) => api.profiles.hide({ session }));
  busy.value = false;
  if (result.ok) {
    markPublished(state.username);
    show("Your profile is hidden from Discover. Existing matches can still view it.");
    emit("changed");
  } else show(result.message, "error");
}

const others = () => props.sections.filter((section) => section.id !== "overview");
</script>

<template>
  <div class="stack overview">
    <section v-if="!mine.visible" class="publish">
      <Sticker kind="rocket" tone="flame" :size="54" :rotate="14" :delay="0.3" style="right: 18px; top: -18px" />
      <h2>{{ missing.length ? "Your profile is a draft" : "Your profile is hidden" }}</h2>
      <template v-if="missing.length">
        <p>Before you can publish, add {{ listInWords(missing) }}.</p>
        <div class="todo">
          <button v-for="item in missing" :key="item.field" type="button" class="btn quiet small" @click="emit('fix', item)">
            Add {{ item.label.replace(/^(a|at least one) /, "") }}
          </button>
        </div>
      </template>
      <p v-else>Everything is in place. Publishing makes you visible in Discover; existing matches can always view your profile.</p>
      <p v-if="publishError" class="alert" role="alert">{{ publishError }}</p>
      <button class="btn" type="button" :disabled="busy || missing.length > 0" @click="publish">Publish profile</button>
    </section>
    <section v-else class="card live">
      <span class="chip good dot">Published</span>
      <p class="muted">{{ ROLE_LABEL[mine.role] }}. You appear in other people's Discover queues.</p>
      <button class="btn quiet small" type="button" :disabled="busy" @click="hide">
        <EyeOff :size="14" aria-hidden="true" /> Unpublish profile
      </button>
    </section>

    <nav class="card parts" aria-label="Profile sections">
      <button v-for="section in others()" :key="section.id" type="button" class="part" @click="go('profile', section.id)">
        <component :is="section.icon" :size="18" class="part-icon" aria-hidden="true" />
        <span class="part-text">
          <span class="part-label">
            {{ section.label }}
            <span v-if="section.missing" class="chip warn dot">Needed to publish</span>
          </span>
          <span class="part-summary">{{ section.summary }}</span>
        </span>
        <ChevronRight :size="18" class="part-go" aria-hidden="true" />
      </button>
    </nav>
  </div>
</template>

<style scoped>
.publish {
  position: relative;
  padding: var(--space-6);
  border-radius: var(--radius-card);
  background: var(--band);
}
.publish h2 {
  margin-bottom: var(--space-1);
  font-size: 1.5rem;
}
.publish p {
  color: var(--muted);
  max-width: 50ch;
}
.todo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}
.live {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.live p {
  margin: 0;
}
.parts {
  display: flex;
  flex-direction: column;
  padding: var(--space-2);
}
.part {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) 18px;
  align-items: center;
  gap: var(--space-4);
  padding: 14px var(--space-4);
  border: 0;
  border-radius: var(--radius-md);
  background: none;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: background var(--dur-fast) ease;
}
.part + .part {
  box-shadow: 0 -1px 0 var(--line);
}
.part:hover {
  background: var(--band);
}
.part-icon,
.part-go {
  color: var(--muted);
}
.part-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.part-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-weight: 500;
}
.part-summary {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--muted);
  font-size: var(--text-sm);
}
</style>
