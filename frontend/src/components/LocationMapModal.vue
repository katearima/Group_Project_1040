<script setup lang="ts">
/**
 * Interactive OpenStreetMap (Leaflet) picker for choosing a campus, neighborhood, or custom area
 * without typing coordinates. Custom locations round to 3 decimals (~110 m) and show an
 * approximate-area circle; points inside a preset campus/neighborhood circle snap to that preset
 * while keeping the map open. Area names come solely from presets or geocoding and cannot be
 * edited into arbitrary text.
 */
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin, Search, X } from "lucide-vue-next";
import {
  CUSTOM_AREA_RADIUS_M,
  PLACES,
  type Place,
  estimateAreaRadiusMeters,
  formatAreaLabel,
  nearestPreset,
  placeNamed,
  roundCoord,
  searchPlaces,
} from "../state/places.ts";
import type { Located } from "./PlacePicker.vue";

interface SearchHit {
  display_name: string;
  lat: string;
  lon: string;
  boundingbox?: string[];
  address?: Record<string, string | undefined>;
}

interface CachedArea {
  label: string;
  radiusMeters: number;
}

const DEFAULT_LAT = 42.3601;
const DEFAULT_LNG = -71.0942;
/** Greater Boston viewbox (west,north,east,south) to bias Nominatim without excluding global results. */
const BOSTON_VIEWBOX = "-71.45,42.55,-70.85,42.15";
/** Nominatim public policy allows at most 1 request/sec; pace calls and cache rounded lookups. */
const NOMINATIM_INTERVAL_MS = 1100;
/**
 * The deployment platform serves pages with `Referrer-Policy: no-referrer`, and OpenStreetMap's
 * tile and Nominatim policies block browser requests that name no referer ("Access blocked"
 * tiles). Tiles and lookups therefore send just this site's origin, never the page path.
 */
const OSM_REFERRER_POLICY: ReferrerPolicy = "strict-origin-when-cross-origin";
const reverseCache = new Map<string, CachedArea>();
let lastNominatimAt = 0;

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function waitForNominatimSlot(signal?: AbortSignal): Promise<void> {
  const wait = NOMINATIM_INTERVAL_MS - (Date.now() - lastNominatimAt);
  await sleepAbortable(wait, signal);
  lastNominatimAt = Date.now();
}

const props = defineProps<{ initial: Located }>();
const emit = defineEmits<{ select: [value: Located]; close: [] }>();

const initialPreset = props.initial.location ? placeNamed(props.initial.location) : undefined;
const startLat = Number.isFinite(props.initial.latitude) ? props.initial.latitude : DEFAULT_LAT;
const startLng = Number.isFinite(props.initial.longitude) ? props.initial.longitude : DEFAULT_LNG;

function fallbackRadiusForLabel(label: string): number {
  const parts = label.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return 750;
  return CUSTOM_AREA_RADIUS_M;
}

const draftLat = ref(initialPreset ? initialPreset.latitude : startLat);
const draftLng = ref(initialPreset ? initialPreset.longitude : startLng);
const draftLocation = ref(initialPreset ? initialPreset.name : props.initial.location);
const initialCached = !initialPreset ? reverseCache.get(`${roundCoord(startLat)},${roundCoord(startLng)}`) : undefined;
const draftRadiusMeters = ref(initialCached?.radiusMeters ?? fallbackRadiusForLabel(draftLocation.value));
const matchedPreset = ref<Place | null>(initialPreset ?? null);
const snapNotice = ref<string | null>(null);

const presetGroups = computed(() => {
  const groups: { label: string; places: Place[] }[] = [];
  for (const place of PLACES) {
    let group = groups.find((each) => each.label === place.group);
    if (!group) {
      group = { label: place.group, places: [] };
      groups.push(group);
    }
    group.places.push(place);
  }
  return groups;
});

const selectedPresetName = computed({
  get: () => matchedPreset.value?.name ?? "",
  set: (name: string) => {
    const place = placeNamed(name);
    if (place) selectPreset(place, `Selected preset area: ${place.name}.`, true);
  },
});

const searchQuery = ref("");
const searching = ref(false);
const presetResults = ref<Place[]>([]);
const searchResults = ref<SearchHit[]>([]);
const searchError = ref<string | null>(null);
const locating = ref(false);
const geoError = ref<string | null>(null);
const reverseBusy = ref(false);
const validationError = ref<string | null>(null);

const mapEl = ref<HTMLElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
let map: L.Map | undefined;
let marker: L.Marker | undefined;
let areaCircle: L.Circle | undefined;
const presetDots = new Map<string, L.CircleMarker>();
let reverseController: AbortController | undefined;

const pinIcon = L.divIcon({
  className: "egg-map-pin",
  html: '<span class="egg-pin-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function areaRadiusMeters(): number {
  return matchedPreset.value ? matchedPreset.value.radiusKm * 1000 : draftRadiusMeters.value;
}

function syncMapVisuals(fit = false) {
  if (!map || !marker || !areaCircle) return;
  const latlng: L.LatLngTuple = [draftLat.value, draftLng.value];
  marker.setLatLng(latlng);
  areaCircle.setLatLng(latlng);
  areaCircle.setRadius(areaRadiusMeters());

  for (const place of PLACES) {
    const dot = presetDots.get(place.name);
    if (!dot) continue;
    const active = matchedPreset.value?.name === place.name;
    dot.setStyle({
      radius: active ? 7 : 5,
      color: active ? "#e8552e" : "#1f3fbf",
      fillColor: active ? "#e8552e" : "#1f3fbf",
      fillOpacity: active ? 0.9 : 0.45,
      weight: active ? 2 : 1,
    });
  }
  if (fit) {
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bounds = areaCircle.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15, animate });
    } else {
      map.setView(latlng, Math.max(map.getZoom(), 13), { animate });
    }
  }
}

/**
 * Resolves a human-readable area name for `(lat, lon)` via a single paced Nominatim `/reverse`
 * call, cached by rounded coordinates so repeated clicks never re-query. With `fit`, the map
 * fits the area circle again once the looked-up radius arrives.
 */
async function reverseLabel(lat: number, lon: number, fit = false) {
  reverseController?.abort();
  const key = `${lat},${lon}`;
  const cached = reverseCache.get(key);
  if (cached !== undefined) {
    reverseBusy.value = false;
    draftLocation.value = cached.label;
    draftRadiusMeters.value = cached.radiusMeters;
    syncMapVisuals(false);
    if (!cached.label) {
      validationError.value = "No named area at this spot — click on land, search by name, or choose a preset.";
    }
    return;
  }

  const controller = new AbortController();
  reverseController = controller;
  reverseBusy.value = true;
  draftLocation.value = "";
  validationError.value = null;

  try {
    await waitForNominatimSlot(controller.signal);
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}` +
      `&lon=${encodeURIComponent(lon)}&zoom=14&addressdetails=1`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      referrerPolicy: OSM_REFERRER_POLICY,
    });
    if (controller.signal.aborted) return;

    if (response.status === 429 || response.status === 403) {
      validationError.value =
        "Location lookup is temporarily rate-limited by OpenStreetMap — wait a moment, or choose a preset.";
      return;
    }
    if (!response.ok) {
      validationError.value = "Couldn't look up this spot right now. Search by name or choose a preset.";
      return;
    }

    const data = (await response.json()) as {
      error?: string;
      display_name?: string;
      boundingbox?: string[];
      address?: Record<string, string | undefined>;
    };
    const found = data.error ? "" : formatAreaLabel(data.address, data.display_name);
    const radiusMeters = found ? estimateAreaRadiusMeters(data.address, data.boundingbox) : CUSTOM_AREA_RADIUS_M;
    reverseCache.set(key, { label: found, radiusMeters });
    if (!matchedPreset.value && !controller.signal.aborted) {
      draftLocation.value = found;
      draftRadiusMeters.value = radiusMeters;
      syncMapVisuals(fit);
      if (!found) {
        validationError.value = "No named area at this spot — click on land, search by name, or choose a preset.";
      }
    }
  } catch (err) {
    if ((err as { name?: string })?.name === "AbortError" || controller.signal.aborted) return;
    validationError.value =
      "Couldn't reach location lookup (it may be temporarily rate-limited). Wait a moment, or choose a preset.";
  } finally {
    if (reverseController === controller) reverseBusy.value = false;
  }
}

function selectPreset(place: Place, note?: string, fit = false) {
  reverseController?.abort();
  reverseBusy.value = false;
  matchedPreset.value = place;
  draftLat.value = place.latitude;
  draftLng.value = place.longitude;
  draftLocation.value = place.name;
  snapNotice.value = note ?? null;
  validationError.value = null;
  syncMapVisuals(fit);
}

function applyPick(
  rawLat: number,
  rawLng: number,
  options: {
    suggestedLabel?: string;
    radiusMeters?: number;
    fit?: boolean;
    fromCurrent?: boolean;
  } = {},
) {
  validationError.value = null;
  geoError.value = null;
  const preset = nearestPreset(rawLat, rawLng);
  if (preset) {
    const prefix = options.fromCurrent ? "Your current location is inside preset area" : "Snapped to nearby preset area";
    selectPreset(preset, `${prefix}: ${preset.name}.`, options.fit);
    return;
  }
  matchedPreset.value = null;
  snapNotice.value = null;
  const lat = roundCoord(rawLat);
  const lng = roundCoord(rawLng);
  draftLat.value = lat;
  draftLng.value = lng;
  draftRadiusMeters.value = options.radiusMeters ?? CUSTOM_AREA_RADIUS_M;
  if (options.suggestedLabel) {
    reverseController?.abort();
    reverseBusy.value = false;
    draftLocation.value = options.suggestedLabel;
    reverseCache.set(`${lat},${lng}`, {
      label: options.suggestedLabel,
      radiusMeters: draftRadiusMeters.value,
    });
  } else {
    void reverseLabel(lat, lng, options.fit);
  }
  syncMapVisuals(options.fit);
}

function clearSearchResults() {
  presetResults.value = [];
  searchResults.value = [];
  searchError.value = null;
}

async function runSearch() {
  const q = searchQuery.value.trim();
  clearSearchResults();
  if (!q) return;

  const matchedPresets = searchPlaces(q).slice(0, 5);
  presetResults.value = matchedPresets;
  searching.value = true;
  try {
    await waitForNominatimSlot();
    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}` +
      `&limit=5&addressdetails=1&viewbox=${BOSTON_VIEWBOX}&bounded=0`;
    const response = await fetch(url, { headers: { Accept: "application/json" }, referrerPolicy: OSM_REFERRER_POLICY });
    if (!response.ok) throw new Error("Search failed");
    const hits = (await response.json()) as SearchHit[];
    const shownPresets = new Set(matchedPresets.map((each) => each.name));
    searchResults.value = hits.filter((hit) => {
      const matched = nearestPreset(Number(hit.lat), Number(hit.lon));
      return !matched || !shownPresets.has(matched.name);
    });
    if (searchResults.value.length === 0 && presetResults.value.length === 0) {
      searchError.value = "No matching places found. Try a neighborhood, campus, or city.";
    }
  } catch {
    if (presetResults.value.length === 0) {
      searchError.value = "Couldn't search places right now. Click on the map or choose a preset instead.";
    }
  } finally {
    searching.value = false;
  }
}

function choosePresetHit(place: Place) {
  clearSearchResults();
  selectPreset(place, `Selected preset area: ${place.name}.`, true);
}

function chooseSearchHit(hit: SearchHit) {
  const lat = Number(hit.lat);
  const lon = Number(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
  clearSearchResults();
  const label = formatAreaLabel(hit.address, hit.display_name) || hit.display_name.split(",")[0]?.trim() || "";
  const radiusMeters = estimateAreaRadiusMeters(hit.address, hit.boundingbox);
  applyPick(lat, lon, { suggestedLabel: label || undefined, radiusMeters, fit: true });
}

function centerOnMe() {
  geoError.value = null;
  if (!("geolocation" in navigator)) {
    geoError.value = "This browser doesn't support location lookup. Search or click the map instead.";
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      locating.value = false;
      applyPick(pos.coords.latitude, pos.coords.longitude, { fit: true, fromCurrent: true });
    },
    () => {
      locating.value = false;
      geoError.value = "Couldn't read your current location. Check browser permissions or pick an area on the map.";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
  );
}

function confirmSelection() {
  const label = draftLocation.value.trim();
  if (reverseBusy.value || !label) {
    validationError.value = "Pick a valid named area on the map, search for a place, or choose a preset first.";
    return;
  }
  const preset = matchedPreset.value;
  if (preset && label === preset.name) {
    emit("select", { location: preset.name, latitude: preset.latitude, longitude: preset.longitude });
    return;
  }
  emit("select", {
    location: label,
    latitude: roundCoord(draftLat.value),
    longitude: roundCoord(draftLng.value),
  });
}

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") emit("close");
}

onMounted(async () => {
  document.addEventListener("keydown", onKey);
  await nextTick();
  if (!mapEl.value) return;

  map = L.map(mapEl.value, {
    center: [draftLat.value, draftLng.value],
    zoom: 14,
    minZoom: 3,
    maxZoom: 15,
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 15,
    referrerPolicy: OSM_REFERRER_POLICY,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  }).addTo(map);

  for (const place of PLACES) {
    const dot = L.circleMarker([place.latitude, place.longitude], {
      radius: 5,
      color: "#1f3fbf",
      fillColor: "#1f3fbf",
      fillOpacity: 0.45,
      weight: 1,
    })
      .bindTooltip(place.name, { direction: "top", offset: [0, -6] })
      .on("click", (event) => {
        L.DomEvent.stopPropagation(event);
        selectPreset(place, `Selected preset area: ${place.name}.`, true);
      })
      .addTo(map);
    presetDots.set(place.name, dot);
  }

  areaCircle = L.circle([draftLat.value, draftLng.value], {
    radius: areaRadiusMeters(),
    color: "#e8552e",
    weight: 1.5,
    fillColor: "#e8552e",
    fillOpacity: 0.14,
    interactive: false,
  }).addTo(map);

  marker = L.marker([draftLat.value, draftLng.value], {
    icon: pinIcon,
    draggable: true,
  }).addTo(map);

  marker.on("dragend", () => {
    if (!marker) return;
    const pos = marker.getLatLng();
    applyPick(pos.lat, pos.lng);
  });

  map.on("click", (event: L.LeafletMouseEvent) => {
    applyPick(event.latlng.lat, event.latlng.lng);
  });

  syncMapVisuals(true);
  setTimeout(() => map?.invalidateSize(), 50);
  searchInput.value?.focus();
});

onUnmounted(() => {
  document.removeEventListener("keydown", onKey);
  reverseController?.abort();
  map?.remove();
});
</script>

<template>
  <Teleport to="body">
    <div class="map-backdrop" @click.self="emit('close')">
      <section class="map-dialog surface" role="dialog" aria-modal="true" aria-labelledby="map-modal-title">
        <header class="map-head">
          <div>
            <h2 id="map-modal-title">Pick your area on the map</h2>
            <p class="muted">Choose a Boston-area preset, search for any city or neighborhood, or click the map.</p>
          </div>
          <button class="icon-btn" type="button" aria-label="Close map" @click="emit('close')">
            <X :size="18" aria-hidden="true" />
          </button>
        </header>

        <div class="map-controls">
          <div class="controls-grid">
            <div class="field preset-select-field">
              <label for="map-preset-select" class="visually-hidden">Boston-area presets</label>
              <select id="map-preset-select" v-model="selectedPresetName" aria-label="Boston-area presets">
                <option value="" disabled>Presets (Boston &amp; campuses)…</option>
                <optgroup v-for="group in presetGroups" :key="group.label" :label="group.label">
                  <option v-for="place in group.places" :key="place.name" :value="place.name">
                    {{ place.name }}
                  </option>
                </optgroup>
              </select>
            </div>

            <form class="search-row" @submit.prevent="runSearch">
              <div class="search-box">
                <Search :size="16" class="search-icon" aria-hidden="true" />
                <input
                  ref="searchInput"
                  v-model="searchQuery"
                  type="text"
                  placeholder="Search a city, campus, or neighborhood"
                  aria-label="Search for a location"
                  @input="clearSearchResults"
                />
              </div>
              <button class="btn quiet small" type="submit" :disabled="searching || !searchQuery.trim()">
                {{ searching ? "Searching…" : "Search" }}
              </button>
            </form>
          </div>

          <div class="geo-row">
            <button class="btn quiet small" type="button" :disabled="locating" @click="centerOnMe">
              <LocateFixed :size="15" aria-hidden="true" />
              {{ locating ? "Locating…" : "Center on my current location" }}
            </button>
            <span class="hint">Browser location permission will be requested only when you click this.</span>
          </div>

          <ul v-if="presetResults.length || searchResults.length" class="hits" role="listbox" aria-label="Search results">
            <li v-for="preset in presetResults" :key="`p:${preset.name}`">
              <button type="button" class="hit preset-hit" @click="choosePresetHit(preset)">
                <MapPin :size="14" aria-hidden="true" />
                <span class="hit-main">{{ preset.name }}</span>
                <small class="hit-meta">Preset · {{ preset.group }}</small>
              </button>
            </li>
            <li v-for="(hit, idx) in searchResults" :key="`n:${idx}`">
              <button type="button" class="hit" @click="chooseSearchHit(hit)">
                <MapPin :size="14" aria-hidden="true" />
                <span class="hit-main">{{ hit.display_name }}</span>
              </button>
            </li>
          </ul>
          <p v-if="searchError" class="hint err">{{ searchError }}</p>
          <p v-if="geoError" class="hint err">{{ geoError }}</p>
        </div>

        <div ref="mapEl" class="leaflet-box" aria-label="Interactive location map"></div>

        <p v-if="snapNotice" class="snap-note" role="status">{{ snapNotice }}</p>

        <footer class="map-foot">
          <div class="field label-field">
            <span class="field-label">Area name shown on your profile</span>
            <div class="selected-area" aria-live="polite">
              <MapPin :size="16" class="pin-muted" aria-hidden="true" />
              <span v-if="reverseBusy" class="muted">Finding nearest named area…</span>
              <strong v-else-if="draftLocation.trim()">{{ draftLocation }}</strong>
              <span v-else class="muted">No area selected yet</span>
              <span v-if="matchedPreset && !reverseBusy" class="chip outline">Preset</span>
              <span v-else-if="draftLocation.trim() && !reverseBusy" class="chip outline">Map area</span>
            </div>
            <span class="hint">Chosen from presets or map lookup so only a real neighborhood, campus, or city is shown.</span>
          </div>
          <p v-if="validationError" class="alert" role="alert">{{ validationError }}</p>
          <div class="foot-actions">
            <button class="btn quiet" type="button" @click="emit('close')">Cancel</button>
            <button
              class="btn"
              type="button"
              :disabled="reverseBusy || !draftLocation.trim()"
              @click="confirmSelection"
            >
              Use this location
            </button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.map-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: rgba(20, 18, 15, 0.35);
}
.map-dialog {
  width: min(700px, 100%);
  max-height: min(92dvh, 800px);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  overflow-y: auto;
}
.map-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}
.map-head h2 {
  margin: 0;
  font-size: 1.375rem;
}
.map-head p {
  margin: 4px 0 0;
  font-size: var(--text-sm);
}
.map-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.controls-grid {
  display: grid;
  grid-template-columns: minmax(190px, 0.85fr) minmax(0, 1.35fr);
  gap: var(--space-2);
  align-items: center;
}
.search-row {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.search-box {
  position: relative;
  flex: 1;
  min-width: 0;
}
.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
  pointer-events: none;
}
.search-box input {
  padding-left: 36px;
}
.geo-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}
.hits {
  list-style: none;
  margin: 0;
  padding: var(--space-1) 0;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--canvas);
  max-height: 160px;
  overflow-y: auto;
}
.hit {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 0;
  background: none;
  text-align: left;
  font-size: var(--text-xs);
  color: var(--ink);
  cursor: pointer;
}
.hit:hover {
  background: var(--band);
}
.hit svg {
  flex: none;
  color: var(--muted);
}
.hit-main {
  flex: 1;
  min-width: 0;
}
.preset-hit .hit-main {
  font-weight: 500;
}
.hit-meta {
  flex: none;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}
.leaflet-box {
  height: 300px;
  min-height: 240px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line-strong);
  overflow: hidden;
  background: var(--band);
}
.snap-note {
  margin: 0;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--band);
  color: var(--ink);
  font-size: var(--text-xs);
  font-weight: 500;
}
.map-foot {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.selected-area {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  padding: var(--space-2) 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--band);
}
.selected-area strong {
  flex: 1;
  font-weight: 500;
  color: var(--ink);
}
.selected-area > span:not(.chip) {
  flex: 1;
  font-size: var(--text-sm);
}
.pin-muted {
  flex: none;
  color: var(--muted);
}
.err {
  color: var(--danger);
}
.foot-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

:deep(.egg-map-pin) {
  background: transparent;
  border: 0;
}
:deep(.egg-pin-dot) {
  display: block;
  width: 20px;
  height: 20px;
  margin: 2px;
  border-radius: 50%;
  background: #000;
  border: 3px solid #fdfcfc;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

@media (max-width: 640px) {
  .controls-grid {
    grid-template-columns: 1fr;
  }
  .map-dialog {
    padding: var(--space-4);
  }
  .leaflet-box {
    height: 240px;
  }
}
</style>
