/**
 * Boston-area places people work from, with coordinates built in, so nobody types latitude and
 * longitude. Others only ever see the place's name; the coordinates rank people by distance.
 * Campus names match what profiles and the seed data already store ("MIT campus").
 */

export interface Place {
  name: string;
  group: string;
  latitude: number;
  longitude: number;
  /** Other names people search for ("kendall" finds Kendall Square anyway; these add "MIT"). */
  aliases?: readonly string[];
}

const place = (group: string, name: string, latitude: number, longitude: number, aliases: string[] = []): Place => ({
  name, group, latitude, longitude, aliases,
});

export const PLACES: readonly Place[] = [
  place("Campuses", "MIT campus", 42.3601, -71.0942, ["Massachusetts Institute of Technology"]),
  place("Campuses", "Harvard campus", 42.377, -71.1167, ["Harvard University", "Harvard College"]),
  place("Campuses", "Northeastern campus", 42.3398, -71.0892, ["Northeastern University", "NEU"]),
  place("Campuses", "BU campus", 42.3505, -71.1054, ["Boston University"]),
  place("Campuses", "Tufts campus", 42.4075, -71.119, ["Tufts University"]),
  place("Campuses", "Wellesley campus", 42.2936, -71.3056, ["Wellesley College"]),
  place("Campuses", "Boston College campus", 42.3355, -71.1685, ["BC"]),

  place("Cambridge", "Kendall Square", 42.3629, -71.0901),
  place("Cambridge", "Central Square", 42.3654, -71.1037),
  place("Cambridge", "Harvard Square", 42.3736, -71.119),
  place("Cambridge", "Inman Square", 42.374, -71.1006),
  place("Cambridge", "Porter Square", 42.3884, -71.1191),
  place("Cambridge", "Cambridgeport", 42.3577, -71.108),
  place("Cambridge", "East Cambridge", 42.37, -71.079),

  place("Somerville and Medford", "Davis Square", 42.3967, -71.1224),
  place("Somerville and Medford", "Union Square", 42.3794, -71.0935),
  place("Somerville and Medford", "Assembly Square", 42.3925, -71.0773),
  place("Somerville and Medford", "Medford", 42.4184, -71.1062),

  place("Boston", "Back Bay", 42.3503, -71.081),
  place("Boston", "Fenway", 42.3429, -71.1003),
  place("Boston", "South End", 42.3388, -71.0765),
  place("Boston", "Seaport", 42.3519, -71.0446),
  place("Boston", "Downtown Boston", 42.3555, -71.0605),
  place("Boston", "Beacon Hill", 42.3588, -71.0707),
  place("Boston", "North End", 42.3647, -71.0542),
  place("Boston", "Allston", 42.3539, -71.1337),
  place("Boston", "Brighton", 42.3484, -71.15),
  place("Boston", "Mission Hill", 42.333, -71.103),
  place("Boston", "Jamaica Plain", 42.3097, -71.1151, ["JP"]),
  place("Boston", "Roxbury", 42.3152, -71.0914),
  place("Boston", "Dorchester", 42.3016, -71.0676),
  place("Boston", "Charlestown", 42.3782, -71.0602),
  place("Boston", "East Boston", 42.3702, -71.0389),

  place("Nearby towns", "Brookline", 42.3318, -71.1212),
  place("Nearby towns", "Newton", 42.337, -71.2092),
  place("Nearby towns", "Watertown", 42.3709, -71.1828),
  place("Nearby towns", "Waltham", 42.3765, -71.2356),
  place("Nearby towns", "Arlington", 42.4154, -71.1565),
  place("Nearby towns", "Malden", 42.4251, -71.0662),
  place("Nearby towns", "Quincy", 42.2529, -71.0023),
  place("Nearby towns", "Wellesley", 42.2968, -71.2924),
];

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

/** The campus of a university as typed ("MIT", "Boston University"), if it's one we know. */
export function campusFor(university: string): Place | undefined {
  const name = CAMPUS_OF[normalize(university)];
  return name ? placeNamed(name) : undefined;
}
