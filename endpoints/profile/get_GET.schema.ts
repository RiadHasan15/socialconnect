import { z } from "zod";

export const schema = z.object({
  username: z.string().min(1, "Username is required"),
});

export type InputType = z.infer<typeof schema>;

const UserPlanSchema = z.union([
  z.literal("free"),
  z.literal("pro"),
  z.literal("elite"),
]);

export const GetGetProfileOutputTypeSchema = z.object({
  id: z.number(),
  username: z.string(),
  displayName: z.string(),
  location: z.string().optional(),
  bio: z.string(),
  plan: UserPlanSchema,
  socialLinks: z.object({
    website: z.string().url().optional(),
    instagram: z.string().url().optional(),
    tiktok: z.string().url().optional(),
    youtube: z.string().url().optional(),
    twitter: z.string().url().optional(),
  }),
  avatarUrl: z.string().url(),
  bannerUrl: z.string().url(),
  joinedDate: z.string(),
  interests: z.array(z.string()),
});

export type GetGetProfileOutputType = z.infer<typeof GetGetProfileOutputTypeSchema>;

export const getGetProfile = async (params: InputType, init?: RequestInit): Promise<GetGetProfileOutputType> => {
  const validatedParams = schema.parse(params);
  const url = new URL(`/_api/profile/get`, window.location.origin);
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
    const errorBody = await result.json();
    throw new Error(errorBody.message || "Failed to fetch profile");
  }

  return result.json();
};