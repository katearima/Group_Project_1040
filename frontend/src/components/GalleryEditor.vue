<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ImagePlus, Trash2 } from "lucide-vue-next";
import { resizeImage } from "../state/images.ts";
import { addGalleryPhoto, galleryOf, loadGallery, removeGalleryPhoto } from "../state/extras.ts";
import { useSession } from "../state/session.ts";
import { useToast } from "../state/toast.ts";

/** Up to four photos of what you've built, your team, or your prototype, shown on your profile. */
const MAX_GALLERY = 4;

const { state } = useSession();
const { show } = useToast();
const me = computed(() => state.username ?? "");

const loaded = computed(() => galleryOf(me.value));
const gallery = computed(() => loaded.value?.ok ? loaded.value.data : []);
const busy = ref(false);
const error = ref<string | null>(null);
const caption = ref("");
const draft = ref<string | null>(null);

watch(me, (user) => void loadGallery(user), { immediate: true });

async function onGalleryFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  error.value = null;
  try {
    draft.value = await resizeImage(file, { maxSide: 1200, maxBytes: 340_000 });
  } catch (problem) {
    error.value = (problem as Error).message;
  }
}

async function addDraft() {
  if (!draft.value || !loaded.value?.ok || busy.value) return;
  error.value = null;
  busy.value = true;
  const result = await addGalleryPhoto(me.value, draft.value, caption.value);
  busy.value = false;
  if (result.ok) {
    draft.value = null;
    caption.value = "";
    show("Photo added.");
  } else error.value = result.message;
}

async function remove(photoId: string) {
  error.value = null;
  const result = await removeGalleryPhoto(me.value, photoId);
  if (!result.ok && result.error !== "NOT_FOUND") error.value = result.message;
}
</script>

<template>
  <p v-if="!loaded" class="hint" role="status">Loading your gallery…</p>
  <div v-else-if="!loaded.ok" class="stack tight">
    <p class="alert" role="alert">{{ loaded.message }}</p>
    <button type="button" class="btn quiet small" @click="loadGallery(me, true)">Try again</button>
  </div>
  <div v-else class="stack">
    <div class="stack tight">
      <p class="hint">Up to {{ MAX_GALLERY }} photos. Everyone who can see your profile sees them.</p>
      <div class="gallery">
        <figure v-for="item in gallery" :key="item.photo" class="tile">
          <img :src="item.image" :alt="item.caption || 'Gallery photo'" />
          <figcaption v-if="item.caption">{{ item.caption }}</figcaption>
          <button type="button" class="remove" :aria-label="`Remove ${item.caption || 'photo'}`" @click="remove(item.photo)">
            <Trash2 :size="14" />
          </button>
        </figure>
        <label v-if="gallery.length < MAX_GALLERY && !draft" class="tile add">
          <ImagePlus :size="22" />
          <span>Add photo</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" class="file" @change="onGalleryFile" />
        </label>
      </div>

      <div v-if="draft" class="draft">
        <img :src="draft" alt="Photo to add" />
        <div class="stack tight grow">
          <div class="field">
            <label for="gallery-caption">Caption (optional)</label>
            <input id="gallery-caption" v-model="caption" maxlength="140" placeholder="Robot arm v2 at demo day" />
          </div>
          <div class="row">
            <button type="button" class="btn quiet small" :disabled="busy" @click="draft = null">Cancel</button>
            <button type="button" class="btn small" :disabled="busy" :aria-busy="busy" @click="addDraft">
              {{ busy ? "Adding…" : "Add to gallery" }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.tight {
  gap: var(--space-1);
}
.grow {
  flex: 1;
  min-width: min(200px, 100%);
}
.hint {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}
.file {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.tile.add:focus-within {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: var(--space-2);
}
.tile {
  position: relative;
  margin: 0;
  aspect-ratio: 1;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--line-strong);
  background: var(--canvas);
}
.tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.tile figcaption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 4px 8px;
  font-size: 12px;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.remove {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #000;
  cursor: pointer;
}
.tile.add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-style: dashed;
  color: var(--muted);
  font-size: var(--text-sm);
  cursor: pointer;
}
.tile.add:hover {
  background: var(--tint-paper);
}
.draft {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  align-items: flex-start;
}
.draft img {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}
</style>
