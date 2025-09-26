"use client"

import { useState } from "react"
import { Search, MessageSquare, Users, RotateCcw, Menu, ArrowLeft, MapPin, Share } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusChangeModal } from "@/components/status-change-modal"

interface Contact {
  id: string
  name: string
  avatar?: string
  status: "online" | "offline" | "away" | "busy"
  lastMessage: string
  timestamp: string
  isGroup?: boolean
  isExternal?: boolean
  messageType?: "join" | "message"
}
interface Message {
  id: string
  sender: string
  content: string
  timestamp: string
  type: "text" | "location" | "system"
  avatar?: string
  location?: {
    address: string
    coordinates: { lat: number; lng: number }
  }
}

export function BBMInterface() {
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<"online" | "offline" | "away" | "busy">("online")
  const [currentView, setCurrentView] = useState<"contacts" | "chat">("contacts")
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)

  const contacts: Contact[] = [
    {
      id: "sales-team",
      name: "Sales Team",
      avatar: "/team-group.jpg",
      status: "online",
      lastMessage: "No problem. We'll talk after",
      timestamp: "1:42 PM",
      isGroup: true,
      messageType: "message",
    },
    {
      id: "jake-gonzalez",
      name: "Jake Gonzalez",
      avatar: "/business-client.png",
      status: "online",
      lastMessage: "Jake Gonzalez joined the chat",
      timestamp: "1:32 PM",
      messageType: "join",
    },
    {
      id: "scott-ashdown",
      name: "Scott Ashdown (External)",
      status: "online",
      lastMessage: "Scott Ashdown (External) joined the chat",
      timestamp: "1:17 PM",
      isExternal: true,
      messageType: "join",
    },
    {
      id: "john-davis",
      name: "John Davis",
      avatar: "/professional-woman-diverse.png",
      status: "online",
      lastMessage: "John Davis joined the chat",
      timestamp: "1:16 PM",
      messageType: "join",
    },
    {
      id: "gideon-smith",
      name: "Gideon Smith",
      avatar: "/business-client.png",
      status: "offline",
      lastMessage: "Understood, talk to you later.",
      timestamp: "1:06 PM",
      messageType: "message",
    },
  ]

  const sampleMessages: Message[] = [
    {
      id: "1",
      sender: "Gideon Smith",
      content: "system_status_change",
      timestamp: "1:37 PM",
      type: "system",
      avatar: "/business-client.png",
    },
    {
      id: "2",
      sender: "Patricia Parker",
      content: "@Patricia Parker let's meet and chat prior to the meeting later today. Where are you working from?",
      timestamp: "1:38 PM",
      type: "text",
      avatar: "/professional-woman-diverse.png",
    },
    {
      id: "3",
      sender: "You",
      content: "location_share",
      timestamp: "1:38 PM",
      type: "location",
      avatar: "/business-client.png",
      location: {
        address: "2240 University Ave E Waterloo ON Canada N2K 0A9",
        coordinates: { lat: 43.4723, lng: -80.5449 },
      },
    },
    {
      id: "4",
      sender: "You",
      content: "Thanks, I'll be over shortly",
      timestamp: "1:40 PM",
      type: "text",
      avatar: "/business-client.png",
    },
    {
      id: "5",
      sender: "You",
      content: "No problem. We'll talk after",
      timestamp: "1:42 PM",
      type: "text",
      avatar: "/business-client.png",
    },
  ]

  const getAvatarInitial = (name: string) => {
    return name.charAt(0).toUpperCase()
  }

  const getAvatarColor = (name: string) => {
    const colors = ["#8BC34A", "#2196F3", "#FF9800", "#9C27B0", "#F44336"]
    const index = name.charCodeAt(0) % colors.length
    return colors[index]
  }

  const handleContactClick = (contact: Contact) => {
    setSelectedContact(contact)
    setCurrentView("chat")
  }

  const handleBackToContacts = () => {
    setCurrentView("contacts")
    setSelectedContact(null)
  }

  // Contacts view
  if (currentView === "contacts") {
    return (
      <div className="bbm-mobile flex flex-col items-center w-full min-h-full">
        <div className="bbm-status-bar w-full max-w-md mx-auto">
          <span>2:25</span>
        </div>
        <div className="bbm-header w-full max-w-md mx-auto">
          <div className="flex items-center justify-between">
            <h1 className="font-medium text-black">Messages</h1>
            <Button variant="ghost" size="sm" className="p-1 h-8 w-8" onClick={() => setShowStatusModal(true)}>
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>
        <div className="flex-1 w-full max-w-md mx-auto overflow-y-auto">
          <div className="p-4 space-y-2">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => handleContactClick(contact)}
              >
                <div className="relative">
                  {contact.avatar ? (
                    <img src={contact.avatar} alt={contact.name} className="w-12 h-12 rounded-full" />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-medium"
                      style={{ backgroundColor: getAvatarColor(contact.name) }}
                    >
                      {getAvatarInitial(contact.name)}
                    </div>
                  )}
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                    contact.status === "online" ? "bg-green-500" : 
                    contact.status === "away" ? "bg-yellow-500" : 
                    contact.status === "busy" ? "bg-red-500" : "bg-gray-400"
                  }`}></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-900 truncate">{contact.name}</h3>
                    <span className="text-xs text-gray-500">{contact.timestamp}</span>
                  </div>
                  <p className="text-sm text-gray-600 truncate">{contact.lastMessage}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Chat view
  if (currentView === "chat" && selectedContact) {
    return (
      <div className="bbm-mobile flex flex-col items-center w-full min-h-full">
        <div className="bbm-status-bar w-full max-w-md mx-auto">
          <span>2:25</span>
        </div>
        <div className="bbm-header w-full max-w-md mx-auto">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="p-1 h-8 w-8" onClick={handleBackToContacts}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <h1 className="font-medium text-black">{selectedContact.name}</h1>
              {selectedContact.isGroup && (
                <div className="w-4 h-4 bg-blue-500 rounded text-white text-xs flex items-center justify-center font-bold">
                  #
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex-1 w-full flex flex-col items-center">
          <div className="w-full max-w-md flex-1 flex flex-col justify-end">
            <div className="flex flex-col gap-2 py-4">
              {sampleMessages.map((message) => (
                <div key={message.id}>
                  {message.type === "system" && (
                    <div className="text-center py-2">
                      <div className="inline-flex items-center gap-2 text-xs text-gray-600">
                        <img src={message.avatar || "/placeholder.svg"} alt="" className="w-5 h-5 rounded-full" />
                        <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                        <span className="text-blue-600 font-medium">{message.sender}</span>
                        <span>{message.timestamp}</span>
                      </div>
                    </div>
                  )}

                  {message.type === "text" && (
                    <div className={`flex items-end gap-2 ${message.sender === "You" ? "flex-row-reverse" : ""}`}>
                      <img
                        src={message.avatar || "/placeholder.svg"}
                        alt=""
                        className="w-8 h-8 rounded-full flex-shrink-0"
                      />
                      <div className={`flex flex-col ${message.sender === "You" ? "items-end" : ""}`}>
                        <div className={`px-3 py-2 rounded-3xl max-w-[320px] ${
                          message.sender === "You" 
                            ? "bg-blue-500 text-white rounded-br-lg" 
                            : "bg-gray-100 text-gray-800 rounded-bl-lg"
                        }`}>
                          <p className="text-sm leading-relaxed">{message.content}</p>
                        </div>
                        <span className={`text-xs text-gray-500 mt-1 ${message.sender === "You" ? "mr-3" : "ml-3"}`}>
                          {message.timestamp}
                        </span>
                      </div>
                    </div>
                  )}

                  {message.type === "location" && message.location && (
                    <div className="flex items-end gap-2 flex-row-reverse">
                      <div className="flex flex-col items-end">
                        <div className="bg-blue-500 px-3 py-2 rounded-3xl rounded-br-lg max-w-[320px] text-white">
                          <div className="flex items-center gap-2 mb-2">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm font-medium">Location</span>
                          </div>
                          <p className="text-sm mb-2">{message.location.address}</p>
                          <p className="text-xs opacity-90 mb-3">Accurate within 100 m</p>
                          <div className="bg-green-200/30 rounded-lg h-16 flex items-center justify-center relative">
                            <MapPin className="w-5 h-5 text-red-400 z-10" />
                            <div className="absolute inset-0 bg-gradient-to-br from-green-300/20 to-green-400/30 rounded-lg"></div>
                          </div>
                        </div>
                        <span className="text-xs text-gray-500 mt-1 mr-3">{message.timestamp}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="p-4 border-t bg-white w-full max-w-md mx-auto">
          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <Input placeholder="Protected. Enter a message" className="pr-20 bg-gray-100 border-none h-10 text-sm" />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <Button variant="ghost" size="sm" className="p-1 h-6 w-6">
                  <Share className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default BBMInterface;
