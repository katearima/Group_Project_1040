import { api } from "../api/client.ts";
import { call } from "./session.ts";
import { useNav } from "./nav.ts";

/**
 * Opens the conversation with `user` in Messages. Matching answers don't carry a conversation
 * id, so it is looked up from the chat list by the other person's username; if none is found,
 * Messages opens without one selected.
 */
export async function openChatWith(user: string): Promise<void> {
  const { go } = useNav();
  const result = await call<{ conversations: { conversation: string; other: string }[] }>("/chats/list", (session) =>
    api.chats.list({ session }),
  );
  const found = result.ok ? result.data.conversations.find((each) => each.other === user) : undefined;
  if (found) go("messages", found.conversation);
  else go("messages");
}
