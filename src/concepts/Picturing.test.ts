import { afterAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { type Db, MongoClient } from "mongodb";
import {
  GalleryFull,
  InvalidImage,
  MAX_IMAGE_BYTES,
  NoProfilePhoto,
  PhotoNotFound,
  PicturingConcept,
  PitchFull,
  validImage,
} from "./Picturing.ts";

// These tests need the MongoDB from compose.yaml: `bun run db:up`.
const client = new MongoClient(process.env.MONGODB_URL!, { serverSelectionTimeoutMS: 5_000 });
const databases: Db[] = [];

function freshDatabase(): Db {
  const database = client.db(`picturing-test-${randomUUID()}`);
  databases.push(database);
  return database;
}

const fresh = () => new PicturingConcept(freshDatabase());

afterAll(async () => {
  await Promise.all(databases.map((database) => database.dropDatabase()));
  await client.close();
});

const dataUrl = (type: string, bytes: number[], padTo = 0) =>
  `data:image/${type};base64,${Buffer.from([...bytes, ...new Array(Math.max(0, padTo - bytes.length)).fill(0)]).toString("base64")}`;
const JPEG = dataUrl("jpeg", [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const JPEG_2 = dataUrl("jpeg", [0xff, 0xd8, 0xff, 0xe1, 9, 9]);
const PNG = dataUrl("png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const WEBP = dataUrl("webp", [...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP"), 1]);
const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute));

describe("validImage", () => {
  test.each([
    ["a JPEG", JPEG, true],
    ["a PNG", PNG, true],
    ["a WebP", WEBP, true],
    ["text claiming to be a JPEG", `data:image/jpeg;base64,${Buffer.from("hello world").toString("base64")}`, false],
    ["a PNG labeled as JPEG", PNG.replace("image/png", "image/jpeg"), false],
    ["a GIF", "data:image/gif;base64,R0lGODlhAQABAAAAACw=", false],
    ["SVG", `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`, false],
    ["a plain URL", "https://example.com/me.jpg", false],
    ["empty text", "", false],
    ["an image over the limit", dataUrl("jpeg", [0xff, 0xd8, 0xff], MAX_IMAGE_BYTES + 1), false],
  ])("%s → %p", (_name, image, expected) => {
    expect(validImage(image)).toBe(expected);
  });

  test("accepts an image exactly at the limit", () => {
    expect(validImage(dataUrl("jpeg", [0xff, 0xd8, 0xff], MAX_IMAGE_BYTES))).toBe(true);
  });
});

describe("profile photo", () => {
  test("has zero runtime arity", () => {
    expect(PicturingConcept.length).toBe(0);
  });

  test("sets, replaces, and removes", async () => {
    const concept = fresh();
    expect(await concept._getProfilePhoto({ user: "keti" })).toEqual([]);
    expect(await concept.setProfilePhoto({ user: "keti", image: JPEG, uploadedAt: at(0) })).toEqual({});
    expect(await concept._getProfilePhoto({ user: "keti" })).toEqual([{ image: JPEG }]);
    await concept.setProfilePhoto({ user: "keti", image: PNG, uploadedAt: at(1) });
    expect(await concept._getProfilePhoto({ user: "keti" })).toEqual([{ image: PNG }]);
    expect(await concept.removeProfilePhoto({ user: "keti" })).toEqual({});
    expect(await concept._getProfilePhoto({ user: "keti" })).toEqual([]);
    await expect(concept.removeProfilePhoto({ user: "keti" })).rejects.toThrow(NoProfilePhoto);
  });

  test("refuses an invalid image without changes", async () => {
    const concept = fresh();
    await concept.setProfilePhoto({ user: "keti", image: JPEG, uploadedAt: at(0) });
    await expect(concept.setProfilePhoto({ user: "keti", image: "data:image/jpeg;base64,AAAA", uploadedAt: at(1) })).rejects.toThrow(InvalidImage);
    expect(await concept._getProfilePhoto({ user: "keti" })).toEqual([{ image: JPEG }]);
  });
});

describe("gallery", () => {
  test("adds photos in upload order with trimmed captions, up to four", async () => {
    const concept = fresh();
    const { photo: first } = await concept.addGalleryPhoto({ user: "keti", image: JPEG, caption: "  Robot arm v2 ", uploadedAt: at(0) });
    const { photo: second } = await concept.addGalleryPhoto({ user: "keti", image: PNG, caption: "", uploadedAt: at(1) });
    await concept.addGalleryPhoto({ user: "keti", image: WEBP, caption: "Team", uploadedAt: at(2) });
    await concept.addGalleryPhoto({ user: "keti", image: JPEG_2, caption: "Demo day", uploadedAt: at(3) });
    await expect(concept.addGalleryPhoto({ user: "keti", image: JPEG, caption: "", uploadedAt: at(4) })).rejects.toThrow(GalleryFull);
    const gallery = await concept._getGallery({ user: "keti" });
    expect(gallery.map((row) => row.caption)).toEqual(["Robot arm v2", "", "Team", "Demo day"]);
    expect(gallery.slice(0, 2)).toEqual([
      { photo: first, image: JPEG, caption: "Robot arm v2" },
      { photo: second, image: PNG, caption: "" },
    ]);
    expect(await concept._getGallery({ user: "bumba" })).toEqual([]);
  });

  test("refuses invalid images and long captions", async () => {
    const concept = fresh();
    await expect(concept.addGalleryPhoto({ user: "keti", image: "nope", caption: "", uploadedAt: at(0) })).rejects.toThrow(InvalidImage);
    await expect(concept.addGalleryPhoto({ user: "keti", image: JPEG, caption: "x".repeat(141), uploadedAt: at(0) })).rejects.toThrow(InvalidImage);
    expect(await concept._getGallery({ user: "keti" })).toEqual([]);
  });

  test("simultaneous uploads compete for one remaining slot in a legacy gallery", async () => {
    const database = freshDatabase();
    const photos = database.collection<{ _id: string; owner: string; image: string; caption: string; uploadedAt: Date }>(
      "picturing.gallery",
    );
    const legacy = ["old-1", "old-2", "old-3"].map((_id) => ({
      _id, owner: "keti", image: JPEG, caption: "", uploadedAt: at(0),
    }));
    await photos.insertMany(legacy);
    const first = new PicturingConcept(database);
    const second = new PicturingConcept(database);
    const upload = (concept: PicturingConcept) =>
      concept.addGalleryPhoto({ user: "keti", image: PNG, caption: "", uploadedAt: at(1) });
    const results = await Promise.allSettled([upload(first), upload(second)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.reason).toBeInstanceOf(GalleryFull);
    expect(await first._getGallery({ user: "keti" })).toHaveLength(4);
    await first.removeGalleryPhoto({ user: "keti", photo: "old-1" });
    await upload(second);
    expect(await first._getGallery({ user: "keti" })).toHaveLength(4);
  });

  test("only the owner removes a photo; removing makes room again", async () => {
    const concept = fresh();
    const { photo } = await concept.addGalleryPhoto({ user: "keti", image: JPEG, caption: "", uploadedAt: at(0) });
    await expect(concept.removeGalleryPhoto({ user: "bumba", photo })).rejects.toThrow(PhotoNotFound);
    await expect(concept.removeGalleryPhoto({ user: "keti", photo: "missing" })).rejects.toThrow(PhotoNotFound);
    expect(await concept.removeGalleryPhoto({ user: "keti", photo })).toEqual({});
    expect(await concept._getGallery({ user: "keti" })).toEqual([]);
  });
});

describe("pitch slides", () => {
  test("adds slides in upload order, up to six, apart from the gallery", async () => {
    const concept = fresh();
    for (let index = 0; index < 4; index += 1) {
      await concept.addGalleryPhoto({ user: "bumba", image: JPEG, caption: "", uploadedAt: at(index) });
    }
    const { slide: first } = await concept.addPitchSlide({ user: "bumba", image: PNG, caption: " Farmers guess when to water ", uploadedAt: at(5) });
    for (let index = 1; index < 6; index += 1) {
      await concept.addPitchSlide({ user: "bumba", image: JPEG, caption: `Slide ${index + 1}`, uploadedAt: at(5 + index) });
    }
    await expect(concept.addPitchSlide({ user: "bumba", image: JPEG, caption: "", uploadedAt: at(20) })).rejects.toThrow(PitchFull);
    const slides = await concept._getPitchSlides({ user: "bumba" });
    expect(slides).toHaveLength(6);
    expect(slides[0]).toEqual({ slide: first, image: PNG, caption: "Farmers guess when to water" });
    expect(slides.map((row) => row.caption).slice(1)).toEqual(["Slide 2", "Slide 3", "Slide 4", "Slide 5", "Slide 6"]);
    expect(await concept._getGallery({ user: "bumba" })).toHaveLength(4);
    expect(await concept._getPitchSlides({ user: "keti" })).toEqual([]);
  });

  test("refuses invalid images and long captions", async () => {
    const concept = fresh();
    await expect(concept.addPitchSlide({ user: "bumba", image: "nope", caption: "", uploadedAt: at(0) })).rejects.toThrow(InvalidImage);
    await expect(concept.addPitchSlide({ user: "bumba", image: JPEG, caption: "x".repeat(141), uploadedAt: at(0) })).rejects.toThrow(InvalidImage);
    expect(await concept._getPitchSlides({ user: "bumba" })).toEqual([]);
  });

  test("simultaneous uploads compete for the last slot", async () => {
    const database = freshDatabase();
    const first = new PicturingConcept(database);
    const second = new PicturingConcept(database);
    for (let index = 0; index < 5; index += 1) {
      await first.addPitchSlide({ user: "bumba", image: JPEG, caption: "", uploadedAt: at(index) });
    }
    const upload = (concept: PicturingConcept) => concept.addPitchSlide({ user: "bumba", image: PNG, caption: "", uploadedAt: at(9) });
    const results = await Promise.allSettled([upload(first), upload(second)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find((result) => result.status === "rejected")?.reason).toBeInstanceOf(PitchFull);
    expect(await first._getPitchSlides({ user: "bumba" })).toHaveLength(6);
  });

  test("only the owner removes a slide, and a gallery id is not a slide", async () => {
    const concept = fresh();
    const { slide } = await concept.addPitchSlide({ user: "bumba", image: JPEG, caption: "", uploadedAt: at(0) });
    const { photo } = await concept.addGalleryPhoto({ user: "bumba", image: JPEG, caption: "", uploadedAt: at(1) });
    await expect(concept.removePitchSlide({ user: "keti", slide })).rejects.toThrow(PhotoNotFound);
    await expect(concept.removePitchSlide({ user: "bumba", slide: photo })).rejects.toThrow(PhotoNotFound);
    expect(await concept.removePitchSlide({ user: "bumba", slide })).toEqual({});
    expect(await concept._getPitchSlides({ user: "bumba" })).toEqual([]);
    expect(await concept._getGallery({ user: "bumba" })).toHaveLength(1);
  });
});
