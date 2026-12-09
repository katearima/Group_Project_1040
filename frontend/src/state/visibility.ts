import { ref } from "vue";
import { api } from "../api/client.ts";
import { useNav } from "./nav.ts";
import { hasEverPublished, markPublished, publishToastMessage } from "./publishing.ts";
import { call, useSession } from "./session.ts";
import { useToast } from "./toast.ts";

/** What is running: publishing, hiding, or nothing. Buttons show it with `aria-busy`. */
export type VisibilityWork = "publish" | "hide" | null;

/**
 * Publishing (showing your profile in Discover) and hiding it, shared by the Profile overview and
 * the Visibility subpage so both behave and word things the same way.
 */
export function useVisibility(changed: () => void) {
  const { go } = useNav();
  const { show } = useToast();
  const { state } = useSession();
  const working = ref<VisibilityWork>(null);
  const error = ref<string | null>(null);

  async function publish() {
    error.value = null;
    const firstPublish = !hasEverPublished(state.username);
    working.value = "publish";
    const result = await call("/profiles/publish", (session) => api.profiles.publish({ session }));
    working.value = null;
    if (result.ok) {
      markPublished(state.username);
      show(publishToastMessage(firstPublish));
      changed();
      if (firstPublish) go("discover");
    } else error.value = result.message;
  }

  /** Takes the profile out of Discover; existing matches can still view it. */
  async function hide() {
    error.value = null;
    working.value = "hide";
    const result = await call("/profiles/hide", (session) => api.profiles.hide({ session }));
    working.value = null;
    if (result.ok) {
      markPublished(state.username);
      show("Your profile is hidden from Discover. Your matches can still see it and message you.");
      changed();
    } else error.value = result.message;
  }

  return { working, error, publish, hide };
}
