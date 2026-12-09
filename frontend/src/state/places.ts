/**
 * Boston-area places people work from, with coordinates and snap radii built in, so nobody types
 * latitude and longitude. Others only ever see the place's name; the coordinates rank people by
 * distance. Campus names match what profiles and the seed data already store ("MIT campus").
 */

export interface Place {
  name: string;
  group: string;
  latitude: number;
  longitude: number;
  /** Approximate footprint radius in kilometers for map display and custom-pin snapping. */
  radiusKm: number;
  /** Other names people search for ("kendall" finds Kendall Square anyway; these add "MIT"). */
  aliases?: readonly string[];
}

export const CUSTOM_AREA_RADIUS_M = 450;

const place = (
  group: string,
  name: string,
  latitude: number,
  longitude: number,
  radiusKm: number,
  aliases: string[] = [],
): Place => ({
  name,
  group,
  latitude,
  longitude,
  radiusKm,
  aliases,
});

export const PLACES: readonly Place[] = [
  place("Campuses", "MIT campus", 42.3601, -71.0942, 0.45, ["Massachusetts Institute of Technology"]),
  place("Campuses", "Harvard campus", 42.377, -71.1167, 0.45, ["Harvard University", "Harvard College"]),
  place("Campuses", "Northeastern campus", 42.3398, -71.0892, 0.55, ["Northeastern University", "NEU"]),
  place("Campuses", "BU campus", 42.3505, -71.1054, 0.55, ["Boston University"]),
  place("Campuses", "Tufts campus", 42.4075, -71.119, 0.55, ["Tufts University"]),
  place("Campuses", "Wellesley campus", 42.2936, -71.3056, 0.65, ["Wellesley College"]),
  place("Campuses", "Boston College campus", 42.3355, -71.1685, 0.65, ["BC"]),

  place("Cambridge", "Kendall Square", 42.3629, -71.0901, 0.35),
  place("Cambridge", "Central Square", 42.3654, -71.1037, 0.35),
  place("Cambridge", "Harvard Square", 42.3736, -71.119, 0.35),
  place("Cambridge", "Inman Square", 42.374, -71.1006, 0.35),
  place("Cambridge", "Porter Square", 42.3884, -71.1191, 0.35),
  place("Cambridge", "Cambridgeport", 42.3577, -71.108, 0.55),
  place("Cambridge", "East Cambridge", 42.37, -71.079, 0.55),

  place("Somerville and Medford", "Davis Square", 42.3967, -71.1224, 0.35),
  place("Somerville and Medford", "Union Square", 42.3794, -71.0935, 0.35),
  place("Somerville and Medford", "Assembly Square", 42.3925, -71.0773, 0.8),
  place("Somerville and Medford", "Medford", 42.4184, -71.1062, 0.9),

  place("Boston", "Back Bay", 42.3503, -71.081, 0.65),
  place("Boston", "Fenway", 42.3429, -71.1003, 0.55),
  place("Boston", "South End", 42.3388, -71.0765, 0.65),
  place("Boston", "Seaport", 42.3519, -71.0446, 0.65),
  place("Boston", "Downtown Boston", 42.3555, -71.0605, 0.55),
  place("Boston", "Beacon Hill", 42.3588, -71.0707, 0.55),
  place("Boston", "North End", 42.3647, -71.0542, 0.55),
  place("Boston", "Allston", 42.3539, -71.1337, 0.85),
  place("Boston", "Brighton", 42.3484, -71.15, 0.85),
  place("Boston", "Mission Hill", 42.333, -71.103, 0.55),
  place("Boston", "Jamaica Plain", 42.3097, -71.1151, 0.9, ["JP"]),
  place("Boston", "Roxbury", 42.3152, -71.0914, 0.9),
  place("Boston", "Dorchester", 42.3016, -71.0676, 0.9),
  place("Boston", "Charlestown", 42.3782, -71.0602, 0.85),
  place("Boston", "East Boston", 42.3702, -71.0389, 0.85),

  place("Nearby towns", "Brookline", 42.3318, -71.1212, 0.85),
  place("Nearby towns", "Newton", 42.337, -71.2092, 1.5),
  place("Nearby towns", "Watertown", 42.3709, -71.1828, 1.5),
  place("Nearby towns", "Waltham", 42.3765, -71.2356, 1.5),
  place("Nearby towns", "Arlington", 42.4154, -71.1565, 1.5),
  place("Nearby towns", "Malden", 42.4251, -71.0662, 1.5),
  place("Nearby towns", "Quincy", 42.2529, -71.0023, 1.5),
  place("Nearby towns", "Wellesley", 42.2968, -71.2924, 0.85),
];

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Spherical great-circle distance in kilometers, matching Recommending's 6371 km Earth radius. */
export function distanceKm(latA: number, lonA: number, latB: number, lonB: number): number {
  if (latA === latB && lonA === lonB) return 0;
  const dLat = toRad(latB - latA);
  const dLon = toRad(lonB - lonA);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(latA)) * Math.cos(toRad(latB)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Rounds custom coordinates to 3 decimals (~110 m) for area-level privacy and fairness with presets. */
export function roundCoord(degrees: number): number {
  return Math.round(degrees * 1000) / 1000;
}

/**
 * Bounded Voronoi snap: returns the closest preset whose `radiusKm` circle contains `(lat, lon)`,
 * or undefined when the point is outside every preset area.
 */
export function nearestPreset(latitude: number, longitude: number): Place | undefined {
  let best: Place | undefined;
  let bestDist = Infinity;
  for (const each of PLACES) {
    const d = distanceKm(latitude, longitude, each.latitude, each.longitude);
    if (d <= each.radiusKm && d < bestDist) {
      best = each;
      bestDist = d;
    }
  }
  return best;
}

/**
 * Estimates a visual area circle radius (in meters) matching what a reader infers from a
 * Nominatim result's specificity and bounding box.
 */
export function estimateAreaRadiusMeters(
  address: Record<string, string | undefined> | undefined,
  boundingbox?: readonly string[],
): number {
  let boxRadius = 0;
  if (boundingbox && boundingbox.length === 4) {
    const [south, north, west, east] = boundingbox.map(Number);
    if ([south, north, west, east].every(Number.isFinite)) {
      boxRadius = (distanceKm(south, west, north, east) * 1000) / 2;
    }
  }
  const hasLocal = !!(
    address?.university ??
    address?.college ??
    address?.neighbourhood ??
    address?.suburb ??
    address?.quarter ??
    address?.city_district ??
    address?.borough ??
    address?.hamlet
  );
  if (hasLocal) {
    return boxRadius >= 450 && boxRadius <= 2000 ? Math.round(boxRadius) : 650;
  }
  const hasCity = !!(address?.city ?? address?.town ?? address?.village ?? address?.municipality);
  if (hasCity) {
    return boxRadius > 0 ? Math.round(Math.min(8000, Math.max(2000, boxRadius))) : 3500;
  }
  return boxRadius > 0 ? Math.round(Math.min(25000, Math.max(5000, boxRadius))) : 10000;
}

/**
 * Formats an OpenStreetMap Nominatim address into a neighborhood/campus + city label without
 * ever leaking house numbers or street names.
 */
export function formatAreaLabel(
  address: Record<string, string | undefined> | undefined,
  fallbackName = "",
): string {
  if (address) {
    const local =
      address.university ??
      address.college ??
      address.neighbourhood ??
      address.suburb ??
      address.quarter ??
      address.city_district ??
      address.borough ??
      address.hamlet;
    const city =
      address.city ?? address.town ?? address.village ?? address.municipality ?? address.island ?? address.county;
    const region = address.state_code ?? address.state ?? address.country;
    const parts: string[] = [];
    for (const part of [local, city, local ? undefined : region]) {
      const trimmed = part?.trim();
      if (trimmed && !parts.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) {
        parts.push(trimmed);
      }
    }
    if (parts.length > 0) return parts.join(", ");
  }
  const cleanFallback = fallbackName.split(",")[0]?.trim() ?? "";
  return /^\d/.test(cleanFallback) ? "" : cleanFallback;
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");
const words = (text: string) => normalize(text).split(/[^a-z0-9]+/).filter(Boolean);

/** The place with this exact name, ignoring case and spacing. */
export function placeNamed(name: string): Place | undefined {
  const key = normalize(name);
  return PLACES.find((each) => normalize(each.name) === key);
}

/**
 * Places matching what someone typed, best first: names starting with it, then names with a
 * word starting with it, then aliases. An empty query lists every place in order.
 */
export function searchPlaces(query: string): Place[] {
  const q = normalize(query);
  if (!q) return [...PLACES];
  const ranked: { place: Place; rank: number }[] = [];
  for (const each of PLACES) {
    const name = normalize(each.name);
    const aliases = (each.aliases ?? []).map(normalize);
    let rank = -1;
    if (name.startsWith(q)) rank = 0;
    else if (words(name).some((word) => word.startsWith(q))) rank = 1;
    else if (aliases.some((alias) => alias.startsWith(q) || words(alias).some((word) => word.startsWith(q)))) rank = 2;
    if (rank >= 0) ranked.push({ place: each, rank });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map((entry) => entry.place);
}

/** University names (and common short forms) mapped to their campus, for filling the field in. */
const CAMPUS_OF: Record<string, string> = {
  "mit": "MIT campus",
  "massachusetts institute of technology": "MIT campus",
  "harvard": "Harvard campus",
  "harvard university": "Harvard campus",
  "harvard college": "Harvard campus",
  "northeastern": "Northeastern campus",
  "northeastern university": "Northeastern campus",
  "neu": "Northeastern campus",
  "bu": "BU campus",
  "boston university": "BU campus",
  "tufts": "Tufts campus",
  "tufts university": "Tufts campus",
  "wellesley": "Wellesley campus",
  "wellesley college": "Wellesley campus",
  "bc": "Boston College campus",
  "boston college": "Boston College campus",
};

/**
 * Schools offered in the University field, as the seed data writes them. Only suggestions: any
 * other school can be typed. The first seven have a campus above, so they also fill in Location.
 */
export const UNIVERSITIES: readonly string[] = [
  "MIT",
  "Harvard",
  "Boston University",
  "Northeastern",
  "Tufts",
  "Wellesley",
  "Boston College",
  "Babson",
  "Berklee College of Music",
  "Brandeis",
  "Emerson College",
  "Olin College of Engineering",
  "UMass Boston",
];

/** Towns, neighborhoods and states that aren't schools, for spotting a place in the University field. */
const NOT_SCHOOLS = new Set([
  "boston", "cambridge", "somerville", "medford", "brookline", "newton", "allston", "brighton",
  "quincy", "waltham", "wellesley hills", "massachusetts", "ma", "usa", "new england",
]);

/**
 * Whether text typed as a university is really a place (a user study participant entered their
 * location there): a town, or one of the non-campus places above, with any ", MA" dropped.
 */
export function looksLikePlace(text: string): boolean {
  const key = normalize(text).replace(/(,\s*|\s+)(ma|massachusetts|usa)$/, "").trim();
  if (!key) return false;
  // A school we know wins, even when a town shares its name (Wellesley).
  if (CAMPUS_OF[key] || UNIVERSITIES.some((school) => normalize(school) === key)) return false;
  if (NOT_SCHOOLS.has(key)) return true;
  const place = placeNamed(key);
  return !!place && place.group !== "Campuses";
}

/** The campus of a university as typed ("MIT", "Boston University"), if it's one we know. */
export function campusFor(university: string): Place | undefined {
  const name = CAMPUS_OF[normalize(university)];
  return name ? placeNamed(name) : undefined;
}
