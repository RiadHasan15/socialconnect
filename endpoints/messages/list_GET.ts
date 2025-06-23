import { ListMessagesOutputType } from "./list_GET.schema";

// Dummy data
const conversations: ListMessagesOutputType = [
  {
    id: "convo1",
    user: {
      id: 1,
      username: "creatorqueen",
      displayName: "Creator Queen",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    },
    lastMessage: {
      content: "Hey! Thanks for subscribing. Let me know if you have any questions.",
      timestamp: "10m ago",
    },
  },
  {
    id: "convo2",
    user: {
      id: 2,
      username: "artisticmind",
      displayName: "Artistic Mind",
      avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    },
    lastMessage: {
      content: "Loved your latest post! The colors are amazing.",
      timestamp: "1h ago",
    },
  },
];

export async function handle(request: Request) {
  // In a real app, you'd get the current user's ID from the session
  // and fetch their conversations from the database.
  try {
    return Response.json(conversations);
  } catch (error) {
    return Response.json({ message: "Failed to fetch conversations" }, { status: 500 });
  }
}