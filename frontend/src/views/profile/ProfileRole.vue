<script setup lang="ts">
import { ref } from "vue";
import { api } from "../../api/client.ts";
import { call } from "../../state/session.ts";
import { useToast } from "../../state/toast.ts";
import { ROLE_LABEL } from "../../state/profiles.ts";
import type { Mine } from "./sections.ts";

/** Widening a founder or builder to both, the only role change there is. */
const props = defineProps<{ mine: Mine }>();
const emit = defineEmits<{ changed: [] }>();

const { show } = useToast();
const changingRole = ref(false);
const rolePitch = ref("");
const roleError = ref<string | null>(null);
const busy = ref(false);

function startRoleChange() {
  changingRole.value = true;
  rolePitch.value = "";
  roleError.value = null;
}

/** A builder's pitch is saved in the same step. */
async function becomeBoth() {
  roleError.value = null;
  busy.value = true;
  const result = await call("/profiles/become-both", (session) =>
    api.profiles["become-both"]({ session, pitch: props.mine.role === "BUILDER" ? rolePitch.value : "" }),
  );
  busy.value = false;
  if (result.ok) {
    changingRole.value = false;
    show("You're now both a founder and a builder. Your recommendations are updating.");
    emit("changed");
  } else roleError.value = result.message;
}
</script>

<template>
  <div class="stack">
    <template v-if="!changingRole">
      <p class="now">You're a <strong>{{ ROLE_LABEL[mine.role].toLowerCase() }}</strong>.</p>
      <div class="section-head">
        <div>
          <h3>{{ mine.role === "BUILDER" ? "Also a founder?" : "Also a builder?" }}</h3>
          <p class="muted">
            {{ mine.role === "BUILDER" ? "Have a startup idea of your own?" : "Open to joining other startups too?" }}
          </p>
        </div>
        <button class="btn quiet small" type="button" @click="startRoleChange">
          {{ mine.role === "BUILDER" ? "Also become a founder" : "Also become a builder" }}
        </button>
      </div>
    </template>
    <template v-else>
      <div>
        <h3>Become a founder and a builder</h3>
        <p class="muted">
          <template v-if="mine.role === 'BUILDER'">You'll now also be matched with other builders.</template>
          <template v-else>Other founders will see you're open to joining their startups too.</template>
          This change can't be undone.
          <template v-if="mine.role === 'BUILDER'">As a founder you need a startup pitch, so add one to confirm.</template>
        </p>
      </div>
      <div v-if="mine.role === 'BUILDER'" class="field">
        <label for="role-pitch">Startup pitch: what are you building, and who do you need?</label>
        <textarea id="role-pitch" v-model="rolePitch" placeholder="One or two sentences are enough."></textarea>
      </div>
      <p v-if="roleError" class="alert" role="alert">{{ roleError }}</p>
      <div class="row">
        <button class="btn quiet" type="button" :disabled="busy" @click="changingRole = false">Cancel</button>
        <button class="btn" type="button" :disabled="busy || (mine.role === 'BUILDER' && !rolePitch.trim())" @click="becomeBoth">
          Confirm
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.now {
  margin: 0;
}
.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
}
h3 {
  margin: 0 0 var(--space-1);
  font-size: 1.0625rem;
}
.section-head p {
  margin: 0;
}
</style>
