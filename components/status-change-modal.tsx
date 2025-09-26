"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface StatusChangeModalProps {
  isOpen: boolean
  onClose: () => void
  currentStatus: "online" | "offline" | "away" | "busy"
  onStatusChange: (status: "online" | "offline" | "away" | "busy") => void
}

export function StatusChangeModal({ isOpen, onClose, currentStatus, onStatusChange }: StatusChangeModalProps) {
  const statuses = [
    { value: "online" as const, label: "Available", color: "bg-black", description: "I'm available to chat" },
    { value: "away" as const, label: "Away", color: "bg-black", description: "I'm away from my device" },
    { value: "busy" as const, label: "Busy", color: "bg-black", description: "I'm busy, please don't disturb" },
    { value: "offline" as const, label: "Offline", color: "bg-black", description: "I'm not available" },
  ]

  const handleStatusChange = (status: "online" | "offline" | "away" | "busy") => {
    onStatusChange(status)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm mx-auto">
        <DialogHeader>
          <DialogTitle>Change Status</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          {statuses.map((status) => (
            <Button
              key={status.value}
              variant={currentStatus === status.value ? "default" : "ghost"}
              className="w-full justify-start h-auto p-3"
              onClick={() => handleStatusChange(status.value)}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full ${status.color}`} />
                <div className="text-left">
                  <div className="font-medium">{status.label}</div>
                  <div className="text-xs text-muted-foreground">{status.description}</div>
                </div>
              </div>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
