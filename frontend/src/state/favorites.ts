import type { Component } from "vue";
import { BookOpen, Clapperboard, Coffee, Film, Gamepad2, Heart, MicVocal, Music, Podcast, Store, Trophy, Tv, UtensilsCrossed } from "lucide-vue-next";
import { FAVORITES } from "../../../src/concepts/prompts.ts";

/** A small icon for each favorite category in `FAVORITES`. */
const ICONS: Record<string, Component> = {
  "song": Music,
  "artist": MicVocal,
  "movie": Clapperboard,
  "movie-genre": Film,
  "tv-show": Tv,
  "book": BookOpen,
  "podcast": Podcast,
  "food": UtensilsCrossed,
  "local-restaurant": Store,
  "drink": Coffee,
  "game": Gamepad2,
  "sports-team": Trophy,
};

const BY_ID = new Map(FAVORITES.map((favorite) => [favorite.id, favorite]));

/** The icon for a favorite category (a heart for anything unknown). */
export const favoriteIcon = (id: string): Component => ICONS[id] ?? Heart;

/** "Favorite song", "Favorite local restaurant", … */
export const favoriteLabel = (id: string): string => `Favorite ${(BY_ID.get(id)?.label ?? id).toLowerCase()}`;

/** An example answer, used as the placeholder. */
export const favoriteExample = (id: string): string => BY_ID.get(id)?.example ?? "";
