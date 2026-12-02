<script setup lang="ts">
/**
 * Picks skills or interests from the shared catalogue (`src/concepts/skills.ts`). Typing
 * filters by the start of any word or alias; with nothing typed the whole catalogue is listed
 * by group. Text that isn't in the catalogue can still be added as a custom entry.
 */
import { computed, nextTick, ref } from "vue";
import { Plus, X } from "lucide-vue-next";
import { INTERESTS, SKILLS } from "../../../src/concepts/skills.ts";

const props = defineProps<{
  id: string;
  label: string;
  kind: "skills" | "interests";
  hint?: string;
  placeholder?: string;
  max?: number;
}>();
const model = defineModel<string[]>({ required: true });

const catalogue = computed(() => (props.kind === "skills" ? SKILLS : INTERESTS));
const query = ref("");
const open = ref(false);
const active = ref(0);
const input = ref<HTMLInputElement | null>(null);
const list = ref<HTMLUListElement | null>(null);

const listId = computed(() => `${props.id}-list`);
const optionId = (index: number) => `${props.id}-opt-${index}`;
const full = computed(() => props.max !== undefined && model.value.length >= props.max);

type Option = { name: string; group?: string; custom: boolean };
type Row = { type: "group"; label: string } | { type: "option"; option: Option; index: number };

/** The choosable options in display order, and the rows (with group headings) that show them. */
const view = computed(() => {
  const results = catalogue.value.search(query.value, model.value);
  const options: Option[] = results.map((entry) => ({ name: entry.name, group: entry.group, custom: false }));
  const text = query.value.trim();
  const known = text !== "" && catalogue.value.find(text) !== undefined;
  const taken = model.value.some((each) => catalogue.value.canonical(each) === catalogue.value.canonical(text));
  if (text !== "" && !known && !taken) options.push({ name: text, custom: true });

  const rows: Row[] = [];
  const grouped = text === "";
  let lastGroup: string | undefined;
  options.forEach((option, index) => {
    if (grouped && option.group !== lastGroup) {
      rows.push({ type: "group", label: option.group ?? "" });
      lastGroup = option.group;
    }
    rows.push({ type: "option", option, index });
  });
  return { options, rows };
});

function isCustom(entry: string): boolean {
  return catalogue.value.find(entry) === undefined;
}

function choose(option: Option) {
  if (full.value) return;
  if (!model.value.some((each) => catalogue.value.canonical(each) === catalogue.value.canonical(option.name))) {
    model.value = [...model.value, option.name];
  }
  query.value = "";
  active.value = 0;
  input.value?.focus();
}

function remove(entry: string) {
  model.value = model.value.filter((each) => each !== entry);
}

function moveTo(index: number) {
  const count = view.value.options.length;
  if (count === 0) return;
  active.value = (index + count) % count;
  void nextTick(() => {
    list.value?.querySelector(`#${CSS.escape(optionId(active.value))}`)?.scrollIntoView({ block: "nearest" });
  });
}

function onInput() {
  open.value = true;
  active.value = 0;
  if (list.value) list.value.scrollTop = 0;
}

function onKey(event: KeyboardEvent) {
  const { options } = view.value;
  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      if (!open.value) open.value = true;
      else moveTo(active.value + 1);
      break;
    case "ArrowUp":
      event.preventDefault();
      if (!open.value) open.value = true;
      else moveTo(active.value - 1);
      break;
    case "Enter": {
      event.preventDefault();
      const option = open.value ? options[active.value] : undefined;
      if (option) choose(option);
      break;
    }
    case "Escape":
      if (open.value) {
        event.preventDefault();
        open.value = false;
      }
      break;
    case "Backspace":
      if (query.value === "" && model.value.length > 0) model.value = model.value.slice(0, -1);
      break;
    case "Tab":
      open.value = false;
      break;
  }
}
</script>

<template>
  <div class="field picker">
    <label :for="props.id">
      {{ label }}
      <span v-if="max !== undefined" class="counter" :class="{ full }">{{ model.length }}/{{ max }}</span>
    </label>
    <div v-if="model.length" class="row wrap" role="list">
      <span
        v-for="entry in model"
        :key="entry"
        class="tag"
        :class="{ custom: isCustom(entry) }"
        role="listitem"
        :title="isCustom(entry) ? 'Not in our list: it only matches people who typed the same thing.' : undefined"
      >
        {{ entry }}
        <button type="button" :aria-label="`Remove ${entry}`" @click="remove(entry)"><X :size="13" aria-hidden="true" /></button>
      </span>
    </div>
    <div class="combo">
      <input
        :id="props.id"
        ref="input"
        v-model="query"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :aria-expanded="open && !full"
        :aria-controls="listId"
        :aria-activedescendant="open && !full && view.options.length ? optionId(active) : undefined"
        :placeholder="full ? `That's the maximum (${max}). Remove one to add another.` : (placeholder ?? 'Type to search, or scroll the list')"
        @focus="open = true"
        @click="open = true"
        @blur="open = false"
        @input="onInput"
        @keydown="onKey"
      />
      <ul v-show="open && !full" :id="listId" ref="list" class="options" role="listbox" :aria-label="label">
        <template v-for="row in view.rows" :key="row.type === 'group' ? `g:${row.label}` : `o:${row.index}`">
          <li v-if="row.type === 'group'" class="group" role="presentation">{{ row.label }}</li>
          <li
            v-else
            :id="optionId(row.index)"
            class="option"
            :class="{ active: row.index === active, custom: row.option.custom }"
            role="option"
            :aria-selected="row.index === active"
            @mousedown.prevent="choose(row.option)"
            @mousemove="active = row.index"
          >
            <template v-if="row.option.custom">
              <Plus :size="14" aria-hidden="true" />
              <span>Add “{{ row.option.name }}”</span>
            </template>
            <template v-else>
              <span>{{ row.option.name }}</span>
              <small v-if="query.trim()">{{ row.option.group }}</small>
            </template>
          </li>
        </template>
        <li v-if="view.options.length === 0" class="empty" role="presentation">Nothing left to add.</li>
      </ul>
    </div>
    <span class="visually-hidden" aria-live="polite">{{ open && query.trim() ? `${view.options.length} suggestions` : "" }}</span>
    <span v-if="hint" class="hint">{{ hint }}</span>
  </div>
</template>

<style scoped>
.picker > label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}
.counter {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 400;
  color: var(--faint);
}
.counter.full {
  color: var(--notice);
}
.tag.custom {
  background: var(--canvas);
  box-shadow: inset 0 0 0 1px var(--line-strong);
}
.combo {
  position: relative;
}
.options {
  position: absolute;
  z-index: 20;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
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
.option.custom {
  justify-content: flex-start;
  color: var(--ink);
  font-weight: 500;
}
.empty {
  padding: 10px 14px;
  font-size: var(--text-sm);
  color: var(--muted);
}
</style>
