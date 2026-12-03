import { readonly, ref } from "vue";

export type RouteName = "discover" | "matches" | "messages" | "profile";
export interface Route {
  name: RouteName;
  /** The conversation open in Messages. */
  id?: string;
}

const NAMES: readonly RouteName[] = ["discover", "matches", "messages", "profile"];

function parse(): Route {
  const [name, raw] = window.location.hash.replace(/^#\/?/, "").split("/");
  const id = raw ? decodeURIComponent(raw) : undefined;
  return NAMES.includes(name as RouteName) ? { name: name as RouteName, id } : { name: "discover" };
}

const route = ref<Route>(parse());
window.addEventListener("hashchange", () => {
  route.value = parse();
});

/** Moves to a page by changing the URL hash, so the back button and a reload keep the place. */
function go(name: RouteName, id?: string) {
  window.location.hash = id ? `/${name}/${encodeURIComponent(id)}` : `/${name}`;
}

/**
 * Moves to a page without adding a history entry, for moves the user didn't ask for (opening the
 * first conversation), so the back button still leaves the page.
 */
function replace(name: RouteName, id?: string) {
  history.replaceState(history.state, "", `#${id ? `/${name}/${encodeURIComponent(id)}` : `/${name}`}`);
  route.value = parse();
}

/** Opens the page a notification's link points to (`/matches`, `/chats/<id>`, `/profile/<user>`). */
function goToLink(link: string) {
  const [, kind, id] = link.split("/");
  if (kind === "chats" && id) go("messages", id);
  else go("matches");
}

export function useNav() {
  return { route: readonly(route), go, replace, goToLink };
}
