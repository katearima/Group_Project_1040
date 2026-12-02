import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { createApplicationHttpHandler } from "./main.ts";
import { dropTestDatabases, freshTestDatabase } from "./test-database.ts";

/** Black-box tests for photos and introductions through the HTTP handler. */

type Json = Record<string, any>;
let handler: ReturnType<typeof createApplicationHttpHandler>;

beforeEach(() => {
  handler = createApplicationHttpHandler({ database: freshTestDatabase() });
});
afterAll(dropTestDatabases);

async function post(path: string, body: unknown): Promise<{ status: number; body: Json }> {
  const response = await handler(
    new Request(`http://localhost/api${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  return { status: response.status, body: (await response.json()) as Json };
}

async function register(username: string): Promise<string> {
  return (await post("/accounts/register", { username, password: "correct-horse" })).body.session;
}

async function publishedProfile(session: string, publish = true, role = "BUILDER") {
  await post("/profiles/create", {
    session,
    role,
    name: "Keti Abashidze",
    university: "MIT",
    major: "CS",
    graduationYear: 2027,
    skills: ["software engineering"],
    experience: "",
    interests: ["data tools"],
    location: "MIT campus",
    latitude: 42.36,
    longitude: -71.09,
    availability: 10,
  });
  if (publish) await post("/profiles/publish", { session });
}

/** A JPEG-signed data URL with `size` bytes. */
const jpeg = (size = 32, fill = 1) => {
  const bytes = Buffer.alloc(size, fill);
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  return `data:image/jpeg;base64,${bytes.toString("base64")}`;
};

describe("photos", () => {
  test("a profile photo is readable by anyone signed in, and removable", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    expect(await post("/photos/profile", { session: bumba, user: "keti" })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });
    // A realistic resized photo is far over the old 16 KiB body limit.
    const photo = jpeg(60_000);
    expect((await post("/photos/set-profile", { session: keti, image: photo })).body).toEqual({ saved: true });
    expect((await post("/photos/profile", { session: bumba, user: "keti" })).body).toEqual({ image: photo });
    expect((await post("/photos/remove-profile", { session: keti })).body).toEqual({ removed: true });
    expect((await post("/photos/remove-profile", { session: keti })).status).toBe(404);
  });

  test("invalid and oversized images are refused", async () => {
    const keti = await register("keti");
    const text = `data:image/jpeg;base64,${Buffer.from("not an image").toString("base64")}`;
    expect(await post("/photos/set-profile", { session: keti, image: text })).toEqual({ status: 400, body: { error: "INVALID_REQUEST" } });
    expect((await post("/photos/set-profile", { session: keti, image: jpeg(370_000) })).status).toBe(400);
    // Bodies over the 512 KiB limit are refused by the HTTP package itself (also INVALID_REQUEST).
    expect((await post("/photos/set-profile", { session: keti, image: jpeg(500_000) })).status).toBe(400);
  });

  test("galleries: four photos, owner-only removal, hidden profiles conceal them", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    await publishedProfile(keti, false);
    const ids: string[] = [];
    for (const [index, caption] of ["Robot arm", "", "Team", "Demo"].entries()) {
      ids.push((await post("/photos/add", { session: keti, image: jpeg(32, index + 1), caption })).body.photo);
    }
    expect(await post("/photos/add", { session: keti, image: jpeg() })).toEqual({ status: 409, body: { error: "CONFLICT" } });
    expect((await post("/photos/my-gallery", { session: keti })).body.photos.map((row: Json) => row.caption)).toEqual([
      "Robot arm",
      "",
      "Team",
      "Demo",
    ]);
    // Hidden profile: the gallery looks missing to others.
    expect((await post("/photos/gallery", { session: bumba, other: "keti" })).status).toBe(404);
    expect((await post("/photos/gallery", { session: bumba, other: "nobody" })).status).toBe(404);
    await post("/profiles/publish", { session: keti });
    expect((await post("/photos/gallery", { session: bumba, other: "keti" })).body.photos).toHaveLength(4);

    expect((await post("/photos/remove", { session: bumba, photo: ids[0] })).status).toBe(404);
    expect((await post("/photos/remove", { session: keti, photo: ids[0] })).body).toEqual({ removed: true });
    expect((await post("/photos/gallery", { session: bumba, other: "keti" })).body.photos[0]).toEqual({
      photo: ids[1],
      image: jpeg(32, 2),
      caption: "",
    });
  });

  test("pitch slides: founders only, six at most, hidden profiles conceal them", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    expect(await post("/photos/add-slide", { session: bumba, image: jpeg() })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });
    await publishedProfile(keti);
    expect(await post("/photos/add-slide", { session: keti, image: jpeg() })).toEqual({ status: 403, body: { error: "FORBIDDEN" } });
    expect((await post("/photos/my-slides", { session: keti })).body).toEqual({ slides: [] });

    await publishedProfile(bumba, false, "FOUNDER");
    const ids: string[] = [];
    for (let index = 0; index < 6; index += 1) {
      ids.push((await post("/photos/add-slide", { session: bumba, image: jpeg(32, index + 1), caption: `Slide ${index + 1}` })).body.slide);
    }
    expect(await post("/photos/add-slide", { session: bumba, image: jpeg() })).toEqual({ status: 409, body: { error: "CONFLICT" } });
    expect((await post("/photos/add-slide", { session: bumba, image: "nope" })).status).toBe(400);
    expect((await post("/photos/my-slides", { session: bumba })).body.slides).toHaveLength(6);
    // Slides are not gallery photos.
    expect((await post("/photos/my-gallery", { session: bumba })).body).toEqual({ photos: [] });

    expect((await post("/photos/slides", { session: keti, other: "bumba" })).status).toBe(404);
    await post("/profiles/set-pitch", { session: bumba, pitch: "Soil sensors" });
    await post("/profiles/publish", { session: bumba });
    expect((await post("/photos/slides", { session: keti, other: "bumba" })).body.slides[0]).toEqual({
      slide: ids[0],
      image: jpeg(32, 1),
      caption: "Slide 1",
    });

    expect((await post("/photos/remove-slide", { session: keti, slide: ids[0] })).status).toBe(404);
    expect((await post("/photos/remove-slide", { session: bumba, slide: ids[0] })).body).toEqual({ removed: true });
    expect((await post("/photos/slides", { session: keti, other: "bumba" })).body.slides.map((row: Json) => row.slide)).toEqual(ids.slice(1));
  });

  test("an invalid session can neither upload nor read", async () => {
    expect((await post("/photos/set-profile", { session: "invented", image: jpeg() })).status).toBe(401);
    expect((await post("/photos/profile", { session: "invented", user: "keti" })).status).toBe(401);
  });
});

describe("introductions", () => {
  const intro = {
    pronouns: "she/her",
    languages: ["English", "Georgian"],
    linkedin: "",
    github: "https://github.com/keti",
    website: "",
    prompts: [{ prompt: "ask-me-about", answer: "robot arms" }],
    favorites: [
      { favorite: "song", answer: "Can't Tell Me Nothing by Kanye" },
      { favorite: "food", answer: "steak" },
      { favorite: "artist", answer: "Kanye" },
    ],
    commitment: "PART_TIME",
    start: "THIS_SEMESTER",
    stage: "PROTOTYPE",
    workMode: "HYBRID",
    compensation: "EQUITY",
  };
  const noPitch = { problem: "", solution: "", traction: "", teamSize: 0, rolesOpen: [], deckLink: "" };
  const pitch = {
    problem: "Small farms overwater.",
    solution: "Cheap soil sensors.",
    traction: "3 pilot farms",
    teamSize: 2,
    rolesOpen: ["iOS engineer"],
    deckLink: "https://docs.google.com/presentation/d/abc",
  };

  test("set and read your own; others read it only while your profile is visible", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    expect((await post("/about/mine", { session: keti })).status).toBe(404);
    expect((await post("/about/set", { session: keti, ...intro })).body).toEqual({ saved: true });
    expect((await post("/about/mine", { session: keti })).body).toEqual({ ...intro, ...noPitch });

    expect((await post("/about/view", { session: bumba, other: "keti" })).status).toBe(404);
    await publishedProfile(keti);
    expect((await post("/about/view", { session: bumba, other: "keti" })).body).toEqual({ ...intro, ...noPitch });
    await publishedProfile(bumba);
    expect(await post("/about/view", { session: keti, other: "bumba" })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });
  });

  test("fields left out default to empty, and invalid ones are refused without changes", async () => {
    const keti = await register("keti");
    expect((await post("/about/set", { session: keti, pronouns: "they/them" })).body).toEqual({ saved: true });
    expect((await post("/about/mine", { session: keti })).body).toEqual({
      pronouns: "they/them",
      languages: [],
      linkedin: "",
      github: "",
      website: "",
      prompts: [],
      favorites: [],
      commitment: "NONE",
      start: "NONE",
      stage: "NONE",
      workMode: "NONE",
      compensation: "NONE",
      ...noPitch,
    });
    expect(await post("/about/set", { session: keti, website: "http://insecure.example" })).toEqual({
      status: 400,
      body: { error: "INVALID_REQUEST" },
    });
    const twice = [{ favorite: "food", answer: "steak" }, { favorite: "food", answer: "sushi" }];
    expect((await post("/about/set", { session: keti, favorites: twice })).status).toBe(400);
    expect((await post("/about/mine", { session: keti })).body.pronouns).toBe("they/them");
  });

  test("a founder sets pitch details, which keep and are kept by the introduction", async () => {
    const bumba = await register("bumba");
    const keti = await register("keti");
    await publishedProfile(bumba, false, "FOUNDER");
    expect((await post("/about/set-pitch", { session: bumba, ...pitch })).body).toEqual({ saved: true });
    expect((await post("/about/mine", { session: bumba })).body).toMatchObject({ ...pitch, pronouns: "", stage: "NONE" });
    await post("/about/set", { session: bumba, ...intro });
    expect((await post("/about/mine", { session: bumba })).body).toEqual({ ...intro, ...pitch });
    await post("/profiles/set-pitch", { session: bumba, pitch: "Soil sensors" });
    await post("/profiles/publish", { session: bumba });
    expect((await post("/about/view", { session: keti, other: "bumba" })).body).toEqual({ ...intro, ...pitch });
    // Fields left out clear: an empty set-pitch clears every pitch detail.
    await post("/about/set-pitch", { session: bumba });
    expect((await post("/about/mine", { session: bumba })).body).toEqual({ ...intro, ...noPitch });
  });

  test("builders, missing profiles, and invalid pitch details are refused without changes", async () => {
    const keti = await register("keti");
    expect(await post("/about/set-pitch", { session: keti, ...pitch })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });
    await publishedProfile(keti);
    expect(await post("/about/set-pitch", { session: keti, ...pitch })).toEqual({ status: 403, body: { error: "FORBIDDEN" } });
    expect((await post("/about/mine", { session: keti })).status).toBe(404);
    const bumba = await register("bumba");
    await publishedProfile(bumba, false, "FOUNDER");
    await post("/about/set-pitch", { session: bumba, ...pitch });
    expect(await post("/about/set-pitch", { session: bumba, ...pitch, deckLink: "http://x.io" })).toEqual({
      status: 400,
      body: { error: "INVALID_REQUEST" },
    });
    expect(await post("/about/set-pitch", { session: bumba, ...pitch, teamSize: 99 })).toEqual({
      status: 400,
      body: { error: "INVALID_REQUEST" },
    });
    expect((await post("/about/mine", { session: bumba })).body).toMatchObject(pitch);
    expect((await post("/about/set-pitch", { session: "invented", ...pitch })).status).toBe(401);
  });

  test("matched users can still read gallery, slides, and introduction after a profile is hidden", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    const ana = await register("ana");
    await publishedProfile(keti, true, "BUILDER");
    await publishedProfile(bumba, false, "FOUNDER");
    await post("/profiles/set-pitch", { session: bumba, pitch: "Soil sensors" });
    await post("/profiles/publish", { session: bumba });
    await publishedProfile(ana, true, "BUILDER");

    await post("/photos/add", { session: bumba, image: jpeg(32, 1), caption: "Hardware" });
    await post("/photos/add-slide", { session: bumba, image: jpeg(32, 2), caption: "Deck" });
    await post("/about/set", { session: bumba, ...intro });
    await post("/about/set-pitch", { session: bumba, ...pitch });

    await post("/matching/show-interest", { session: keti, other: "bumba" });
    await post("/matching/show-interest", { session: bumba, other: "keti" });
    await post("/profiles/hide", { session: bumba });

    // Matched Keti still sees gallery, slides, and introduction; unmatched Ana gets 404.
    expect((await post("/photos/gallery", { session: keti, other: "bumba" })).body.photos).toHaveLength(1);
    expect((await post("/photos/slides", { session: keti, other: "bumba" })).body.slides).toHaveLength(1);
    expect((await post("/about/view", { session: keti, other: "bumba" })).body).toEqual({ ...intro, ...pitch });

    expect((await post("/photos/gallery", { session: ana, other: "bumba" })).status).toBe(404);
    expect((await post("/photos/slides", { session: ana, other: "bumba" })).status).toBe(404);
    expect((await post("/about/view", { session: ana, other: "bumba" })).status).toBe(404);
  });
});
