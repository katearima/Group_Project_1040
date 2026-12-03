<script setup lang="ts">
/**
 * Picks one Boston-area place (`src/state/places.ts`). The box shows the current choice; typing
 * filters by the start of any word or alias, and with nothing typed every place is listed by
 * area. Choosing one sets its name and coordinates together, so coordinates are never typed.
 */
import { computed, nextTick, ref, watch } from "vue";
import { Map as MapIcon, MapPin } from "lucide-vue-next";
import { type Place, placeNamed, searchPlaces } from "../state/places.ts";
import LocationMapModal from "./LocationMapModal.vue";

export interface Located {
  location: string;
  latitude: number;
  longitude: number;
}

const props = defineProps<{ id: string; label: string; hint?: string }>();
const model = defineModel<Located>({ required: true });

const query = ref(model.value.location);
const typing = ref(false);
const open = ref(false);
const mapOpen = ref(false);
const active = ref(0);
const list = ref<HTMLUListElement | null>(null);

const listId = computed(() => `${props.id}-list`);
const optionId = (index: number) => `${props.id}-opt-${index}`;
/** A location saved before this list existed, which stays until another place is chosen. */
const unlisted = computed(() => model.value.location.trim() !== "" && !placeNamed(model.value.location));

// Show the current choice whenever the person isn't typing (including when the parent fills it in).
watch(() => model.value.location, (location) => {
  if (!typing.value) query.value = location;
});

const options = computed(() => searchPlaces(typing.value ? query.value : ""));
const rows = computed(() => {
  const grouped = !typing.value || !query.value.trim();
  const result: ({ type: "group"; label: string } | { type: "option"; place: Place; index: number })[] = [];
  let lastGroup: string | undefined;
  options.value.forEach((place, index) => {
    if (grouped && place.group !== lastGroup) {
      result.push({ type: "group", label: place.group });
      lastGroup = place.group;
    }
    result.push({ type: "option", place, index });
  });
  return result;
});

function openList() {
  open.value = true;
  const current = options.value.findIndex((place) => place.name === model.value.location);
  moveTo(current >= 0 ? current : 0, "center");
}

function choose(place: Place) {
  model.value = { location: place.name, latitude: place.latitude, longitude: place.longitude };
  typing.value = false;
  query.value = place.name;
  open.value = false;
}

function openMap() {
  open.value = false;
  typing.value = false;
  query.value = model.value.location;
  mapOpen.value = true;
}

function chooseFromMap(picked: Located) {
  model.value = picked;
  typing.value = false;
  query.value = picked.location;
  mapOpen.value = false;
}

function moveTo(index: number, block: ScrollLogicalPosition = "nearest") {
  const count = options.value.length;
  if (count === 0) return;
  active.value = (index + count) % count;
  void nextTick(() => {
    list.value?.querySelector(`#${CSS.escape(optionId(active.value))}`)?.scrollIntoView({ block });
  });
}

function onFocus(event: FocusEvent) {
  (event.target as HTMLInputElement).select();
  openList();
}

function onInput() {
  typing.value = true;
  open.value = true;
  active.value = 0;
  if (list.value) list.value.scrollTop = 0;
}

/** Leaving the box without choosing keeps the earlier choice. */
function onBlur() {
  open.value = false;
  typing.value = false;
  query.value = model.value.location;
}

function onKey(event: KeyboardEvent) {
  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      if (!open.value) openList();
      else moveTo(active.value + 1);
      break;
    case "ArrowUp":
      event.preventDefault();
      if (!open.value) openList();
      else moveTo(active.value - 1);
      break;
    case "Enter": {
      event.preventDefault();
      const place = open.value ? options.value[active.value] : undefined;
      if (place) choose(place);
      break;
    }
    case "Escape":
      if (open.value) {
        event.preventDefault();
        onBlur();
      }
      break;
    case "Tab":
      open.value = false;
      break;
  }
}
</script>

<template>
  <div class="field place-picker">
    <label :for="props.id">{{ label }}</label>
    <div class="place-row">
      <div class="combo">
        <MapPin :size="16" class="pin" aria-hidden="true" />
        <input
          :id="props.id"
          v-model="query"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          :aria-expanded="open"
          :aria-controls="listId"
          :aria-activedescendant="open && options.length ? optionId(active) : undefined"
          placeholder="Search a campus or neighborhood"
          @focus="onFocus"
          @click="!open && openList()"
          @blur="onBlur"
          @input="onInput"
          @keydown="onKey"
        />
        <ul v-show="open" :id="listId" ref="list" class="options" role="listbox" :aria-label="label">
          <template v-for="row in rows" :key="row.type === 'group' ? `g:${row.label}` : `o:${row.place.name}`">
            <li v-if="row.type === 'group'" class="group" role="presentation">{{ row.label }}</li>
            <li
              v-else
              :id="optionId(row.index)"
              class="option"
              :class="{ active: row.index === active, chosen: row.place.name === model.location }"
              role="option"
              :aria-selected="row.place.name === model.location"
              @mousedown.prevent="choose(row.place)"
              @mousemove="active = row.index"
            >
              <span>{{ row.place.name }}</span>
              <small v-if="typing && query.trim()">{{ row.place.group }}</small>
            </li>
          </template>
          <li v-if="options.length === 0" class="empty" role="presentation">
            No preset match — use the map to pick any city or neighborhood.
          </li>
          <li class="map-option" role="option" aria-selected="false" @mousedown.prevent="openMap">
            <MapIcon :size="14" aria-hidden="true" />
            <span>Search or pin another location on the map…</span>
          </li>
        </ul>
      </div>
      <button class="btn quiet map-btn" type="button" aria-label="Pick location on map" @click="openMap">
        <MapIcon :size="16" aria-hidden="true" /> Map
      </button>
    </div>
    <span class="visually-hidden" aria-live="polite">{{ open && typing && query.trim() ? `${options.length} places` : "" }}</span>
    <span v-if="unlisted" class="hint">Custom area “{{ model.location }}”. Click Map to adjust or pick a preset above.</span>
    <span v-else-if="hint" class="hint">{{ hint }}</span>

    <LocationMapModal
      v-if="mapOpen"
      :initial="model"
      @select="chooseFromMap"
      @close="mapOpen = false"
    />
  </div>
</template>

<style scoped>
.place-row {
  display: flex;
  gap: var(--space-2);
  align-items: stretch;
}
.combo {
  position: relative;
  flex: 1;
  min-width: 0;
}
.map-btn {
  padding: 0 14px;
  min-height: 46px;
}
.map-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  margin-top: var(--space-1);
  border-top: 1px solid var(--line);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--ink);
  cursor: pointer;
}
.map-option:hover {
  background: var(--band);
}
.pin {
  position: absolute;
  left: 14px;
  top: 15px;
  color: var(--muted);
  pointer-events: none;
}
.combo input {
  padding-left: 38px;
}
.options {
  position: absolute;
  z-index: 20;
  top: calc(100% + 6px);
  left: 0;
  width: max(100%, 300px);
  max-width: calc(100vw - 32px);
  max-height: 300px;
  overflow-y: auto;
  margin: 0;
  padding: var(--space-1) 0;
  list-style: none;
  background: var(--canvas);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lift);
  overscroll-behavior: contain;
}
.group {
  position: sticky;
  top: calc(-1 * var(--space-1));
  padding: var(--space-2) 14px var(--space-1);
  background: var(--canvas);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--faint);
}
.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: 7px 14px;
  font-size: var(--text-sm);
  color: var(--text);
  cursor: pointer;
}
.option small {
  color: var(--faint);
  font-size: var(--text-xs);
  white-space: nowrap;
}
.option.active {
  background: var(--band);
  color: var(--ink);
}
.option.chosen {
  font-weight: 600;
  color: var(--ink);
}
.empty {
  padding: 10px 14px;
  font-size: var(--text-sm);
  color: var(--muted);
}
</style>
