import { z } from "zod";

export const schema = z.object({
  recipientId: z.number(),
  content: z.string().min(1, "Message content cannot be empty."),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  success: boolean;
  message: string;
};

export const postSend = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/messages/send`, {
    method: "POST",
    body: JSON.stringify(validatedInput),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!result.ok) {
    const errorBody = await result.json();
    throw new Error(errorBody.message || "Failed to send message");
  }

  return result.json();
};