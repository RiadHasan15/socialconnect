import { schema, GetConversationOutputType } from "./conversation_GET.schema";

// Dummy data
const conversations: Record<string, GetConversationOutputType> = {
  convo1: {
    user: {
      id: 1,
      username: "creatorqueen",
      displayName: "Creator Queen",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    },
    messages: [
      { id: "msg1", senderId: 1, content: "Hey! Thanks for subscribing. Let me know if you have any questions.", timestamp: "12m ago" },
      { id: "msg2", senderId: 100, content: "Hi! Happy to be here. Your work is amazing!", timestamp: "11m ago" },
      { id: "msg3", senderId: 1, content: "Thank you so much! That means a lot.", timestamp: "10m ago" },
    ],
  },
  convo2: {
    user: {
      id: 2,
      username: "artisticmind",
      displayName: "Artistic Mind",
      avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1760&q=80",
    },
    messages: [
      { id: "msg4", senderId: 100, content: "Loved your latest post! The colors are amazing.", timestamp: "1h ago" },
    ],
  },
};

export async function handle(request: Request) {
  try {
    const url = new URL(request.url);
    const input = schema.parse({
      conversationId: url.searchParams.get("conversationId"),
    });

    const conversation = conversations[input.conversationId];

    if (!conversation) {
      return Response.json({ message: "Conversation not found" }, { status: 404 });
    }

    return Response.json(conversation);
  } catch (error) {
    if (error instanceof Error) {
      return Response.json({ message: error.message }, { status: 400 });
    }
    return Response.json({ message: "An unknown error occurred" }, { status: 500 });
  }
}