"use client"

import { useState } from "react"
import { ChatWindow } from "./chat-window"
import { ContactList } from "./contact-list"
import { MessageInput } from "./message-input"
import { UserProfile } from "./user-profile"

export function MessengerInterface() {
  const [selectedContact, setSelectedContact] = useState<string | null>("creative-director")
  const [messages, setMessages] = useState([
    {
      id: "1",
      sender: "creative-director",
      content: "Hey! Are you here?",
      timestamp: "13:53",
      status: "delivered",
      type: "text" as const,
    },
    {
      id: "2",
      sender: "me",
      content: "Yeah...",
      timestamp: "13:53",
      status: "read",
      type: "text" as const,
    },
    {
      id: "3",
      sender: "creative-director",
      content: "Great work on the slides! Love it! Just one more thing...",
      timestamp: "13:53",
      status: "delivered",
      type: "text" as const,
    },
  ])

  const contacts = [
    {
      id: "creative-director",
      name: "Creative Director",
      avatar: "/professional-woman-diverse.png",
      status: "online",
      lastMessage: "Great work on the slides!",
      timestamp: "13:53",
      unread: 0,
    },
    {
      id: "design-team",
      name: "Design Team",
      avatar: "/team-group.jpg",
      status: "online",
      lastMessage: "Meeting at 3pm",
      timestamp: "12:30",
      unread: 2,
    },
    {
      id: "client-feedback",
      name: "Client Feedback",
      avatar: "/business-client.png",
      status: "offline",
      lastMessage: "Looks great!",
      timestamp: "Yesterday",
      unread: 0,
    },
  ]

  const handleSendMessage = (content: string, type: "text" | "ping" = "text") => {
    if (!selectedContact) return

    const newMessage = {
      id: Date.now().toString(),
      sender: "me",
      content,
      timestamp: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
      status: "sent" as const,
      type,
    }

    setMessages((prev) => [...prev, newMessage])
  }

  return (
    <div className="flex h-screen max-w-6xl mx-auto">
      {/* Sidebar */}
      <div className="w-80 bg-white/80 backdrop-blur-sm border-r border-white/50">
        <UserProfile />
        <ContactList contacts={contacts} selectedContact={selectedContact} onSelectContact={setSelectedContact} />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedContact ? (
          <>
            <ChatWindow messages={messages} selectedContact={selectedContact} contacts={contacts} />
            <MessageInput onSendMessage={handleSendMessage} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
              <p>Choose a contact to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
