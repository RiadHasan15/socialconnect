"use client"

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Settings, Bell } from "lucide-react"

export function UserProfile() {
  return (
    <div className="p-4 border-b border-white/50">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold bbm-purple">Tip Messenger</h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Bell className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <Avatar className="h-12 w-12">
            <AvatarImage src="/user-profile-illustration.png" alt="Your profile" />
            <AvatarFallback>You</AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
        </div>

        <div className="flex-1">
          <h3 className="font-medium text-foreground">Your Name</h3>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              Available
            </Badge>
            <span className="text-xs text-muted-foreground">Online</span>
          </div>
        </div>
      </div>
    </div>
  )
}
