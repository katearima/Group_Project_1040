<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { api } from "../../api/client.ts";
import RolePicker from "../../components/RolePicker.vue";
import { call } from "../../state/session.ts";
import { useToast } from "../../state/toast.ts";
import { ROLE_LABEL } from "../../state/profiles.ts";
import type { Mine } from "./sections.ts";

/**
 * Choosing founder, builder, or both. Any change can be undone by choosing again: becoming a builder
 * keeps the pitch and needed skills, hidden, for when a founder role is chosen again.
 */
const props = defineProps<{ mine: Mine }>();
const emit = defineEmits<{ changed: [] }>();

type Role = Mine["role"];
const isFounder = (role: Role) => role === "FOUNDER" || role === "BOTH";

const { show } = useToast();
const choice = ref<Role>(props.mine.role);
const pitch = ref("");
/** The server asked for a pitch: a published builder without a kept one is becoming a founder. */
const askPitch = ref(false);
const error = ref<string | null>(null);
const busy = ref(false);

watch(
  () => props.mine.role,
  (role) => (choice.value = role),
);
watch(choice, () => {
  askPitch.value = false;
  error.value = null;
});

const changed = computed(() => choice.value !== props.mine.role);

/** What the chosen change means, in one or two sentences. */
const effect = computed(() => {
  const from = props.mine.role;
  const to = choice.value;
  if (to === "BUILDER")
    return "You'll stop seeing other builders in Discover. Your startup pitch is kept, hidden, in case you switch back.";
  // Founders and Both meet everyone; only two builders never meet (`compatible` in ProfileSetting).
  if (from === "BUILDER") return "You'll also meet other builders, and everyone will see your startup pitch.";
  if (to === "BOTH") return "Your profile will say you're also open to joining other startups. Who you meet stays the same.";
  return "Your profile will no longer say you're open to joining other startups. Who you meet stays the same.";
});

async function save() {
  error.value = null;
  busy.value = true;
  const role = choice.value;
  const result = await call("/profiles/set-role", (session) =>
    api.profiles["set-role"]({ session, role, pitch: askPitch.value ? pitch.value : "" }),
  );
  busy.value = false;
  if (result.ok) {
    askPitch.value = false;
    pitch.value = "";
    show(`You're now ${role === "BOTH" ? "a founder and a builder" : `a ${ROLE_LABEL[role].toLowerCase()}`}. Your recommendations are updating.`);
    emit("changed");
  } else if (result.error === "INVALID_REQUEST" && isFounder(role) && !askPitch.value) {
    askPitch.value = true;
  } else error.value = result.message;
}
</script>

<template>
  <div class="stack">
    <p class="now">
      You're {{ mine.role === "BOTH" ? "a founder and a builder" : `a ${ROLE_LABEL[mine.role].toLowerCase()}` }}.
      Change it whenever you like.
    </p>
    <RolePicker v-model="choice" name="role-change" :disabled="busy" :hint="!changed" />
    <template v-if="changed">
      <p class="muted effect">{{ effect }}</p>
      <div v-if="askPitch" class="field">
        <label for="role-pitch">Startup pitch: what are you building, and who do you need?</label>
        <textarea id="role-pitch" v-model="pitch" placeholder="One or two sentences are enough."></textarea>
        <span class="hint">Your profile is published, so founders need a pitch before others see it.</span>
      </div>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <div class="row">
        <button class="btn quiet" type="button" :disabled="busy" @click="choice = mine.role">Cancel</button>
        <button class="btn" type="button" :disabled="busy || (askPitch && !pitch.trim())" :aria-busy="busy" @click="save">
          {{ busy ? "Saving…" : `Switch to ${choice === "BOTH" ? "both" : ROLE_LABEL[choice].toLowerCase()}` }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.now,
.effect {
  margin: 0;
}
</style>
