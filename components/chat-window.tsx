"use client"

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Button } from "./ui/button"
import { MessageSquare, Phone, Video, MoreVertical } from "lucide-react"

interface Message {
  id: string
  sender: string
  content: string
  timestamp: string
  status: "sent" | "delivered" | "read"
  type: "text" | "ping"
}

interface Contact {
  id: string
  name: string
  avatar: string
  status: "online" | "offline"
}

interface ChatWindowProps {
  messages: Message[]
  selectedContact: string
  contacts: Contact[]
}

export function ChatWindow({ messages, selectedContact, contacts }: ChatWindowProps) {
  const contact = contacts.find((c) => c.id === selectedContact)

  if (!contact) return null

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-white/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={contact.avatar || "/placeholder.svg"} alt={contact.name} />
              <AvatarFallback>{contact.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-medium text-foreground">{contact.name}</h3>
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${contact.status === "online" ? "bg-green-500" : "bg-gray-400"}`}
                />
                <span className="text-sm text-muted-foreground capitalize">{contact.status}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon">
              <Phone className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <Video className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.sender === "me" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-xs lg:max-w-md ${
                message.sender === "me" ? "bg-primary text-primary-foreground" : "bbm-bubble"
              } rounded-2xl px-4 py-2 relative`}
            >
              {message.type === "ping" ? (
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  <span className="font-medium">PING!</span>
                </div>
              ) : (
                <p className={`text-sm ${message.sender === "me" ? "text-primary-foreground" : "bbm-purple"}`}>
                  {message.content}
                </p>
              )}

              <div className="flex items-center justify-between mt-1 gap-2">
                <span
                  className={`text-xs ${
                    message.sender === "me" ? "text-primary-foreground/70" : "text-muted-foreground"
                  }`}
                >
                  {message.timestamp}
                </span>

                {message.sender === "me" && (
                  <div className="flex items-center gap-1">
                    {message.status === "sent" && <span className="text-xs text-primary-foreground/70">D</span>}
                    {message.status === "delivered" && <span className="text-xs text-primary-foreground/70">D</span>}
                    {message.status === "read" && <span className="text-xs text-primary-foreground/70">R</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
