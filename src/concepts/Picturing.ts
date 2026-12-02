import { type Collection, type Db, type IndexDescription, MongoServerError, ObjectId } from "mongodb";
import { db as projectDatabase } from "../db.ts";

export type User = string;
export type GalleryPhoto = string;
export type PitchSlide = string;

/** Largest decoded image Picturing keeps; the browser shrinks photos well below this. */
export const MAX_IMAGE_BYTES = 360_000;
export const MAX_GALLERY_PHOTOS = 4;
export const MAX_PITCH_SLIDES = 6;
export const MAX_CAPTION_LENGTH = 140;

export const INVALID_IMAGE_DETAIL = "Choose a JPEG, PNG, or WebP image under 350 KB.";
export const INVALID_GALLERY_IMAGE_DETAIL =
  "Choose a JPEG, PNG, or WebP image under 350 KB, with a caption of at most 140 characters.";
export const NO_PROFILE_PHOTO_DETAIL = "You have no profile photo.";
export const GALLERY_FULL_DETAIL = "You can have up to 4 gallery photos. Remove one first.";
export const PITCH_FULL_DETAIL = "You can have up to 6 pitch slides. Remove one first.";
export const PHOTO_NOT_FOUND_DETAIL = "No such photo.";

/** Refusal INVALID_IMAGE. */
export class InvalidImage extends Error {}
/** Refusal NO_PROFILE_PHOTO. */
export class NoProfilePhoto extends Error {}
/** Refusal GALLERY_FULL. */
export class GalleryFull extends Error {}
/** Refusal PITCH_FULL. */
export class PitchFull extends Error {}
/** Refusal PHOTO_NOT_FOUND. */
export class PhotoNotFound extends Error {}

/** The first bytes each accepted format must start with. */
const SIGNATURES: Record<string, (bytes: Uint8Array) => boolean> = {
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => b[index] === value),
  webp: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
};

function ascii(bytes: Uint8Array, from: number, to: number): string {
  return String.fromCharCode(...bytes.subarray(from, to));
}

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

/** Whether `image` is a JPEG, PNG, or WebP data URL whose bytes really are that format, within the size limit. */
export function validImage(image: unknown): image is string {
  if (typeof image !== "string" || image.length > MAX_IMAGE_BYTES * 1.4 + 64) return false;
  const match = DATA_URL.exec(image);
  if (!match) return false;
  const bytes = Buffer.from(match[2]!, "base64");
  return bytes.length > 0 && bytes.length <= MAX_IMAGE_BYTES && SIGNATURES[match[1]!]!(bytes);
}

interface ProfilePhotoDocument {
  _id: User;
  image: string;
  uploadedAt: Date;
}

/** A gallery photo or pitch slide. `_id` is an ObjectId's hex string, so sorting by `_id` keeps upload order. */
interface CaptionedDocument {
  _id: string;
  owner: User;
  slot?: number;
  image: string;
  caption: string;
  uploadedAt: Date;
}

/** Lets each person show a profile photo, a small gallery, and pitch slides. Images live in MongoDB, not in a snapshot. */
export class PicturingConcept {
  readonly #profile: Collection<ProfilePhotoDocument>;
  readonly #gallery: Collection<CaptionedDocument>;
  readonly #slides: Collection<CaptionedDocument>;
  #indexes: Promise<unknown> | undefined;

  /** Defaults to the project database in `src/db.ts`; tests pass their own (keeps arity zero). */
  constructor(database: Db = projectDatabase, name = "Picturing") {
    const prefix = name.toLowerCase();
    this.#profile = database.collection(`${prefix}.profile`);
    this.#gallery = database.collection(`${prefix}.gallery`);
    this.#slides = database.collection(`${prefix}.slides`);
  }

  async setProfilePhoto({ user, image, uploadedAt }: { user: User; image: string; uploadedAt: Date }): Promise<Record<string, never>> {
    if (!validImage(image)) throw new InvalidImage(INVALID_IMAGE_DETAIL);
    await this.#profile.replaceOne({ _id: user }, { image, uploadedAt: new Date(uploadedAt.getTime()) }, { upsert: true });
    return {};
  }

  async removeProfilePhoto({ user }: { user: User }): Promise<Record<string, never>> {
    const { deletedCount } = await this.#profile.deleteOne({ _id: user });
    if (deletedCount === 0) throw new NoProfilePhoto(NO_PROFILE_PHOTO_DETAIL);
    return {};
  }

  async addGalleryPhoto(input: { user: User; image: string; caption: string; uploadedAt: Date }): Promise<{ photo: GalleryPhoto }> {
    const photo = await this.#append(this.#gallery, MAX_GALLERY_PHOTOS, () => new GalleryFull(GALLERY_FULL_DETAIL), input);
    return { photo };
  }

  async removeGalleryPhoto({ user, photo }: { user: User; photo: GalleryPhoto }): Promise<Record<string, never>> {
    const { deletedCount } = await this.#gallery.deleteOne({ _id: photo, owner: user });
    if (deletedCount === 0) throw new PhotoNotFound(PHOTO_NOT_FOUND_DETAIL);
    return {};
  }

  async addPitchSlide(input: { user: User; image: string; caption: string; uploadedAt: Date }): Promise<{ slide: PitchSlide }> {
    const slide = await this.#append(this.#slides, MAX_PITCH_SLIDES, () => new PitchFull(PITCH_FULL_DETAIL), input);
    return { slide };
  }

  async removePitchSlide({ user, slide }: { user: User; slide: PitchSlide }): Promise<Record<string, never>> {
    const { deletedCount } = await this.#slides.deleteOne({ _id: slide, owner: user });
    if (deletedCount === 0) throw new PhotoNotFound(PHOTO_NOT_FOUND_DETAIL);
    return {};
  }

  async _getProfilePhoto({ user }: { user: User }): Promise<{ image: string }[]> {
    const found = await this.#profile.findOne({ _id: user });
    return found === null ? [] : [{ image: found.image }];
  }

  async _getGallery({ user }: { user: User }): Promise<{ photo: GalleryPhoto; image: string; caption: string }[]> {
    const found = await this.#gallery.find({ owner: user }).sort({ _id: 1 }).toArray();
    return found.map((row) => ({ photo: row._id, image: row.image, caption: row.caption }));
  }

  async _getPitchSlides({ user }: { user: User }): Promise<{ slide: PitchSlide; image: string; caption: string }[]> {
    const found = await this.#slides.find({ owner: user }).sort({ _id: 1 }).toArray();
    return found.map((row) => ({ slide: row._id, image: row.image, caption: row.caption }));
  }

  /**
   * Appends a captioned image to `collection`, refusing with `full()` once the owner has `max`. Each row takes a
   * free slot under a unique (owner, slot) index, so simultaneous uploads cannot exceed `max`.
   */
  async #append(
    collection: Collection<CaptionedDocument>,
    max: number,
    full: () => Error,
    { user, image, caption, uploadedAt }: { user: User; image: string; caption: string; uploadedAt: Date },
  ): Promise<string> {
    if (!validImage(image) || typeof caption !== "string" || caption.trim().length > MAX_CAPTION_LENGTH) {
      throw new InvalidImage(INVALID_GALLERY_IMAGE_DETAIL);
    }
    await this.#ready();
    const existing = await collection.find({ owner: user }, { projection: { slot: 1 } }).toArray();
    if (existing.length >= max) throw full();
    // Earlier gallery uploads have no slot. Reserve the first slots for them until they are removed.
    const legacyCount = existing.filter((row) => row.slot === undefined).length;
    const occupied = new Set(existing.map((row) => row.slot));
    const id = new ObjectId().toHexString();
    const document = { _id: id, owner: user, image, caption: caption.trim(), uploadedAt: new Date(uploadedAt.getTime()) };
    for (let slot = legacyCount; slot < max; slot += 1) {
      if (occupied.has(slot)) continue;
      try {
        await collection.insertOne({ ...document, slot });
        return id;
      } catch (error) {
        // A concurrent upload claimed this slot. Try the next one.
        if (!(error instanceof MongoServerError && error.code === 11000 && error.keyPattern?.slot === 1)) throw error;
      }
    }
    throw full();
  }

  #ready(): Promise<unknown> {
    const indexes: IndexDescription[] = [
      { key: { owner: 1, _id: 1 } },
      { key: { owner: 1, slot: 1 }, unique: true, partialFilterExpression: { slot: { $exists: true } } },
    ];
    this.#indexes ??= Promise.all([this.#gallery.createIndexes(indexes), this.#slides.createIndexes(indexes)]).catch((error) => {
      this.#indexes = undefined;
      throw error;
    });
    return this.#indexes;
  }
}
