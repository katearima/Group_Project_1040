import { readonly, ref } from "vue";

export type RouteName = "discover" | "matches" | "messages" | "profile" | "person";
export interface Route {
  name: RouteName;
  /** The conversation open in Messages, or the username whose profile is open in Person. */
  id?: string;
}

const NAMES: readonly RouteName[] = ["discover", "matches", "messages", "profile", "person"];

function parse(): Route {
  const [name, raw] = window.location.hash.replace(/^#\/?/, "").split("/");
  const id = raw ? decodeURIComponent(raw) : undefined;
  if (name === "person" && !id) return { name: "matches" };
  return NAMES.includes(name as RouteName) ? { name: name as RouteName, id } : { name: "discover" };
}

const route = ref<Route>(parse());
/**
 * The page a profile was opened from (Discover, Matches, or a conversation in Messages), for the back button
 * and the highlighted tab. A profile opened directly, from a link or a notification, goes back to Matches.
 */
const from = ref<Route>({ name: "matches" });
window.addEventListener("hashchange", () => {
  const previous = route.value;
  route.value = parse();
  if (route.value.name === "person" && previous.name !== "person" && previous.name !== "profile") from.value = previous;
});

/** Moves to a page by changing the URL hash, so the back button and a reload keep the place. */
function go(name: RouteName, id?: string) {
  window.location.hash = id ? `/${name}/${encodeURIComponent(id)}` : `/${name}`;
}

/** Opens the page a notification's link points to (`/matches`, `/chats/<id>`, `/profile/<user>`). */
function goToLink(link: string) {
  const [, kind, id] = link.split("/");
  if (kind === "chats" && id) go("messages", id);
  else if (kind === "profile" && id) go("person", id);
  else go("matches");
}

export function useNav() {
  return { route: readonly(route), from: readonly(from), go, goToLink };
}
