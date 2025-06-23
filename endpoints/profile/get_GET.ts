import { schema, GetGetProfileOutputType } from "./get_GET.schema";

// Dummy data - in a real app, this would come from a database
const users: Record<string, GetGetProfileOutputType> = {
  creatorqueen: {
    id: 1,
    username: "creatorqueen",
    displayName: "Creator Queen",
    location: "Los Angeles, CA",
    bio: "Artist | Dreamer | Hustler. Welcome to my world of creativity. Unlock exclusive content by subscribing!",
    plan: "elite",
    socialLinks: {
      instagram: "https://instagram.com/creatorqueen",
      tiktok: "https://tiktok.com/@creatorqueen",
      youtube: "https://youtube.com/@creatorqueen",
      twitter: "https://twitter.com/creatorqueen",
    },
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    bannerUrl: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
    joinedDate: "June 2023",
    interests: ["Art", "Fashion", "Photography", "Travel"],
  },
  artisticmind: {
    id: 2,
    username: "artisticmind",
    displayName: "Artistic Mind",
    location: "New York, NY",
    bio: "Digital artist creating vibrant worlds. PRO subscribers get access to tutorials and high-res downloads.",
    plan: "pro",
    socialLinks: {
      instagram: "https://instagram.com/artisticmind",
      tiktok: "https://tiktok.com/@artisticmind",
    },
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    bannerUrl: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80",
    joinedDate: "January 2023",
    interests: ["Digital Art", "Illustration", "Gaming"],
  },
};

export async function handle(request: Request) {
  try {
    const url = new URL(request.url);
    const input = schema.parse({
      username: url.searchParams.get("username"),
    });

    const user = users[input.username];

    if (!user) {
      return Response.json({ message: "User not found" }, { status: 404 });
    }

    return Response.json(user);
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ message: error.message }, { status: 400 });
    }
    return Response.json({ message: "An unknown error occurred" }, { status: 500 });
  }
}