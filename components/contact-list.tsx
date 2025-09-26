"use client"

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Search, Plus } from "lucide-react"

interface Contact {
  id: string
  name: string
  avatar: string
  status: "online" | "offline"
  lastMessage: string
  timestamp: string
  unread: number
}

interface ContactListProps {
  contacts: Contact[]
  selectedContact: string | null
  onSelectContact: (contactId: string) => void
}

export function ContactList({ contacts, selectedContact, onSelectContact }: ContactListProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-4 border-b border-white/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search conversations..." className="pl-10 bg-white/50 border-white/50" />
        </div>
      </div>

      {/* Contacts */}
      <div className="flex-1 overflow-y-auto">
        {contacts.map((contact) => (
          <button
            key={contact.id}
            onClick={() => onSelectContact(contact.id)}
            className={`w-full p-4 text-left hover:bg-white/50 transition-colors border-b border-white/30 ${
              selectedContact === contact.id ? "bg-white/70" : ""
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={contact.avatar || "/placeholder.svg"} alt={contact.name} />
                  <AvatarFallback>{contact.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div
                  className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                    contact.status === "online" ? "bg-green-500" : "bg-gray-400"
                  }`}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-foreground truncate">{contact.name}</h4>
                  <span className="text-xs text-muted-foreground">{contact.timestamp}</span>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground truncate">{contact.lastMessage}</p>
                  {contact.unread > 0 && (
                    <Badge variant="default" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {contact.unread}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* New Chat Button */}
      <div className="p-4 border-t border-white/50">
        <Button className="w-full bg-transparent" variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>
    </div>
  )
}
