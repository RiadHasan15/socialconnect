import { z } from "zod";

export const schema = z.object({}); // No input for listing messages

export type InputType = z.infer<typeof schema>;

export const ListMessagesOutputTypeSchema = z.array(
  z.object({
    id: z.string(),
    user: z.object({
      id: z.number(),
      username: z.string(),
      displayName: z.string(),
      avatarUrl: z.string().url(),
    }),
    lastMessage: z.object({
      content: z.string(),
      timestamp: z.string(),
    }),
  })
);

export type ListMessagesOutputType = z.infer<typeof ListMessagesOutputTypeSchema>;

export const getListMessages = async (init?: RequestInit): Promise<ListMessagesOutputType> => {
  const result = await fetch(`/_api/messages/list`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    throw new Error("Failed to fetch message list");
  }

  return result.json();
};