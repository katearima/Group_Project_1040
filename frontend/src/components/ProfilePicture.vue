<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { resizeImage } from "../state/images.ts";
import { photoOf, removeProfilePhoto, saveProfilePhoto } from "../state/portraits.ts";
import { useSession } from "../state/session.ts";
import { useToast } from "../state/toast.ts";
import Avatar from "./Avatar.vue";
import AvatarPicker from "./AvatarPicker.vue";

/**
 * One place to choose how you're pictured: upload a photo, or use a drawn figure. A photo wins
 * everywhere while you have one; removing it brings your figure back.
 */
const { state } = useSession();
const { show } = useToast();
const me = computed(() => state.username ?? "");
const photo = computed(() => photoOf(me.value));

type Mode = "figure" | "photo";
const mode = ref<Mode>("figure");
// Open on whatever others see now; the photo arrives with the first avatar read.
watch(photo, (now, before) => {
  if (now && !before) mode.value = "photo";
}, { immediate: true });

const busy = ref(false);
/** True while removing, so only the upload button shows the busy state while a photo uploads. */
const removing = ref(false);
const error = ref<string | null>(null);

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  error.value = null;
  busy.value = true;
  try {
    const image = await resizeImage(file, { maxSide: 320, square: true, maxBytes: 80_000 });
    const result = await saveProfilePhoto(me.value, image);
    if (result.ok) show("Profile photo saved.");
    else error.value = result.message;
  } catch (problem) {
    error.value = (problem as Error).message;
  } finally {
    busy.value = false;
  }
}

async function removePhoto() {
  error.value = null;
  busy.value = true;
  removing.value = true;
  const result = await removeProfilePhoto(me.value);
  busy.value = false;
  removing.value = false;
  if (result.ok || result.error === "NOT_FOUND") {
    mode.value = "figure";
    show("Photo removed. Your figure shows again.");
  } else error.value = result.message;
}
</script>

<template>
  <div class="stack">
    <div class="now">
      <p class="strong">{{ photo ? "Others see your photo." : "Others see your figure." }}</p>
      <p class="hint">Both are optional. Without a photo, your drawn figure shows next to your name.</p>
    </div>

    <div class="segmented" role="tablist" aria-label="Profile picture type">
      <button
        v-for="option in [{ value: 'figure', label: 'Drawn figure' }, { value: 'photo', label: 'Photo' }] as const"
        :key="option.value"
        type="button"
        role="tab"
        :aria-selected="mode === option.value"
        :class="{ on: mode === option.value }"
        @click="mode = option.value"
      >
        {{ option.label }}
      </button>
    </div>

    <div v-if="mode === 'photo'" class="stack" role="tabpanel">
      <div class="row wrap photo-row">
        <Avatar :username="me" :size="88" />
        <label class="btn small upload" :class="{ disabled: removing }" :aria-busy="busy && !removing">
          {{ busy ? "Saving…" : photo ? "Replace photo" : "Upload a photo" }}
          <input type="file" accept="image/jpeg,image/png,image/webp" class="file" :disabled="busy" @change="onFile" />
        </label>
        <button v-if="photo" type="button" class="btn quiet small" :disabled="busy" :aria-busy="removing" @click="removePhoto">
          {{ removing ? "Removing…" : "Remove photo" }}
        </button>
      </div>
      <p class="hint">JPEG, PNG or WebP. We crop and resize your photo. Any signed-in user can see it, even while your profile is a draft.</p>
    </div>

    <div v-else class="stack" role="tabpanel">
      <div v-if="photo" class="notice row wrap">
        <span>Your photo is showing instead of this figure.</span>
        <button type="button" class="btn quiet small" :disabled="busy" :aria-busy="removing" @click="removePhoto">
          {{ removing ? "Removing…" : "Remove photo" }}
        </button>
      </div>
      <AvatarPicker />
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.photo-row {
  align-items: center;
  gap: var(--space-3);
}
.now p {
  margin: 0;
}
.strong {
  font-weight: 500;
  color: var(--ink);
}
.hint {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.segmented {
  display: inline-flex;
  align-self: flex-start;
  padding: 3px;
  border-radius: 999px;
  background: var(--band);
  box-shadow: inset 0 0 0 1px var(--line);
}
.segmented button {
  border: none;
  background: none;
  padding: 6px 16px;
  border-radius: 999px;
  font: inherit;
  font-size: var(--text-sm);
  color: var(--muted);
  cursor: pointer;
}
.segmented button.on {
  background: var(--canvas);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), inset 0 0 0 1px var(--line-strong);
}
.segmented button:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.upload {
  position: relative;
  cursor: pointer;
}
.upload:focus-within {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.upload[aria-busy="true"] {
  cursor: progress;
}
.upload.disabled {
  opacity: 0.5;
  pointer-events: none;
}
.file {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.notice {
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--notice-tint);
  color: var(--notice);
  font-size: var(--text-sm);
}
</style>
