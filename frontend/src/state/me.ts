import { reactive, readonly, watch } from "vue";
import { api } from "../api/client.ts";
import type { PublicProfile } from "./profiles.ts";
import { call, useSession } from "./session.ts";

/**
 * The signed-in person's own profile, loaded once per session, so other people's cards can
 * show how well they fit (for example, which needed skills you have). `null` until loaded or
 * when there is no profile. Call `refreshMe` after changing your profile.
 */
const me = reactive<{ profile: PublicProfile | null }>({ profile: null });
let loading: Promise<void> | null = null;

export async function refreshMe(): Promise<void> {
  const result = await call<PublicProfile>("/profiles/mine", (session) => api.profiles.mine({ session }));
  me.profile = result.ok ? result.data : null;
}

const { state } = useSession();
watch(
  () => state.session,
  () => {
    me.profile = null;
    loading = null;
  },
);

export function useMe() {
  if (state.session && loading === null) loading = refreshMe();
  return readonly(me);
}
