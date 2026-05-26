"use client"

import type { DocumentStatus } from "@/types/database"
import { CheckCircle, AlertCircle, Loader2, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface StatusPillProps {
  status: DocumentStatus
  className?: string
}

export function StatusPill({ status, className }: StatusPillProps) {
  const config = {
    ready: {
      label: "Ready",
      icon: CheckCircle,
      className:
        "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
    },
    uploading: {
      label: "Uploading",
      icon: Loader2,
      className: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
      spin: true,
    },
    parsing: {
      label: "Parsing",
      icon: Loader2,
      className: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
      spin: true,
    },
    segmenting: {
      label: "Segmenting",
      icon: Loader2,
      className: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
      spin: true,
    },
    simplifying: {
      label: "Simplifying",
      icon: Loader2,
      className:
        "bg-amber-500/20 text-amber-400 border border-amber-500/30",
      spin: true,
    },
    generating_audio: {
      label: "Generating Audio",
      icon: Loader2,
      className:
        "bg-amber-500/20 text-amber-400 border border-amber-500/30",
      spin: true,
    },
    creating_pack: {
      label: "Creating Pack",
      icon: Loader2,
      className:
        "bg-amber-500/20 text-amber-400 border border-amber-500/30",
      spin: true,
    },
    error: {
      label: "Error",
      icon: AlertCircle,
      className: "bg-red-500/20 text-red-400 border border-red-500/30",
    },
  } satisfies Record<
    DocumentStatus,
    {
      label: string
      icon: typeof CheckCircle
      className: string
      spin?: boolean
    }
  >

  const item = config[status] ?? {
    label: status,
    icon: Clock,
    className: "bg-gray-500/20 text-gray-400 border border-gray-500/30",
  }

  const Icon = item.icon
  const spin = "spin" in item && item.spin

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5",
        "px-2.5 py-0.5 rounded-full",
        "text-xs font-medium",
        item.className,
        className,
      )}
    >
      <Icon className={cn("w-3 h-3", spin && "animate-spin")} />
      {item.label}
    </span>
  )
}
