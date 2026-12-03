/**
 * Fills a running app with the sample people in `seed-people.ts`, through the public API, so every
 * reaction (recommendations, portraits, introductions) runs exactly as it does for real sign-ups.
 *
 *   SEED_PASSWORD=... bun run seed                  # local server on :8080
 *   SEED_URL=https://… SEED_PASSWORD=... bun run seed
 *   SEED_GROUP=campus SEED_PASSWORD=... bun run seed   # only the ten in seed-campus-people.ts
 *
 * Safe to run again: an existing account is signed into and its profile updated. Requests pause
 * when the host's rate limit (120 per minute per client) answers 429.
 */
import { CAMPUS_ABOUT, CAMPUS_PEOPLE } from "./seed-campus-people.ts";
import { ABOUT as ORIGINAL_ABOUT, CAMPUSES, PEOPLE as ORIGINAL_PEOPLE, type SeedPerson } from "./seed-people.ts";

const BASE = `${(process.env.SEED_URL ?? "http://localhost:8080").replace(/\/+$/, "")}/api`;
const PASSWORD = process.env.SEED_PASSWORD ?? "";

/** SEED_GROUP: "original" (the first 25), "campus" (the ten newer ones), or unset for everyone. */
const GROUP = process.env.SEED_GROUP ?? "all";
const GROUPS: Record<string, readonly SeedPerson[]> = {
  original: ORIGINAL_PEOPLE,
  campus: CAMPUS_PEOPLE,
  all: [...ORIGINAL_PEOPLE, ...CAMPUS_PEOPLE],
};
const PEOPLE = GROUPS[GROUP];
const ABOUT = { ...ORIGINAL_ABOUT, ...CAMPUS_ABOUT };

type Reply = { status: number; body: Record<string, any> };

async function post(path: string, body: unknown): Promise<Reply> {
  for (;;) {
    const response = await fetch(BASE + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 429) {
      const wait = Number(response.headers.get("retry-after") ?? 60);
      console.log(`  rate limited; waiting ${wait}s`);
      await Bun.sleep(wait * 1000);
      continue;
    }
    return { status: response.status, body: (await response.json().catch(() => ({}))) as Record<string, any> };
  }
}

async function sessionFor(person: SeedPerson): Promise<string | null> {
  const registered = await post("/accounts/register", { username: person.username, password: PASSWORD });
  if (registered.status === 200) return registered.body.session;
  const signedIn = await post("/accounts/sign-in", { username: person.username, password: PASSWORD });
  if (signedIn.status === 200) return signedIn.body.session;
  console.warn(`  ${person.username}: taken by an account with a different password; skipped`);
  return null;
}

function profileFields(person: SeedPerson) {
  return {
    name: person.name,
    university: person.university,
    major: person.major,
    graduationYear: person.graduationYear,
    skills: person.skills,
    experience: person.experience,
    interests: person.interests,
    ...(person.place ?? CAMPUSES[person.campus ?? "MIT"]),
    availability: person.availability,
  };
}

/** Fails loudly on anything other than success. */
function expectOk(person: SeedPerson, step: string, reply: Reply) {
  if (reply.status !== 200) throw new Error(`${person.username}: ${step} answered ${reply.status} ${JSON.stringify(reply.body)}`);
}

async function seed(person: SeedPerson): Promise<"new" | "updated" | "skipped"> {
  const session = await sessionFor(person);
  if (!session) return "skipped";
  const fields = profileFields(person);
  const created = await post("/profiles/create", { session, role: person.role, ...fields });
  const isNew = created.status === 200;
  if (!isNew) {
    if (created.status !== 409) expectOk(person, "create profile", created);
    expectOk(person, "update profile", await post("/profiles/update", { session, ...fields }));
  }
  if (person.pitch) expectOk(person, "set pitch", await post("/profiles/set-pitch", { session, pitch: person.pitch }));
  if (person.neededSkills) {
    expectOk(person, "set needed skills", await post("/profiles/set-needed-skills", { session, skills: person.neededSkills }));
  }
  expectOk(person, "publish", await post("/profiles/publish", { session }));
  if (person.avatar) expectOk(person, "set avatar", await post("/avatars/set", { session, ...person.avatar }));
  const intro = ABOUT[person.username];
  if (intro) expectOk(person, "set about", await post("/about/set", { session, linkedin: "", github: "", website: "", ...intro }));
  if (person.pitchDetails) {
    expectOk(person, "set pitch details", await post("/about/set-pitch", { session, deckLink: "", ...person.pitchDetails }));
  }
  await post("/accounts/sign-out", { session });
  return isNew ? "new" : "updated";
}

if (!PEOPLE) {
  console.error(`Unknown SEED_GROUP "${GROUP}"; use original, campus, or leave it unset.`);
  process.exit(1);
}

if (PASSWORD.length < 8) {
  console.error("Set SEED_PASSWORD (8+ characters): the password every sample account gets.");
  process.exit(1);
}

const health = await fetch(BASE.replace(/\/api$/, "/health")).catch(() => null);
if (!health?.ok) {
  console.error(`No healthy app at ${BASE.replace(/\/api$/, "")}. Start it with \`bun run start\` (and \`bun run db:up\`).`);
  process.exit(1);
}

console.log(`Seeding ${PEOPLE.length} people into ${BASE}`);
const counts = { new: 0, updated: 0, skipped: 0 };
for (const person of PEOPLE) {
  const outcome = await seed(person);
  counts[outcome]++;
  console.log(`  ${outcome.padEnd(7)} ${person.username} (${person.role.toLowerCase()})`);
}
console.log(`Done: ${counts.new} new, ${counts.updated} updated, ${counts.skipped} skipped.`);
