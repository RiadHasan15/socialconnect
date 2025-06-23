import { z } from "zod";

export const schema = z.object({
  conversationId: z.string().min(1, "Conversation ID is required"),
});

export type InputType = z.infer<typeof schema>;

export const GetConversationOutputTypeSchema = z.object({
  user: z.object({
    id: z.number(),
    username: z.string(),
    displayName: z.string(),
    avatarUrl: z.string().url(),
  }),
  messages: z.array(
    z.object({
      id: z.string(),
      senderId: z.number(),
      content: z.string(),
      timestamp: z.string(),
    })
  ),
});

export type GetConversationOutputType = z.infer<typeof GetConversationOutputTypeSchema>;

export const getConversation = async (params: InputType, init?: RequestInit): Promise<GetConversationOutputType> => {
  const validatedParams = schema.parse(params);
  const url = new URL(`/_api/messages/conversation`, window.location.origin);
  url.search = new URLSearchParams(validatedParams).toString();

  const result = await fetch(url.toString(), {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    throw new Error("Failed to fetch conversation");
  }

  return result.json();
};