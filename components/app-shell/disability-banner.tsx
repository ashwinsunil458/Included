"use client";

import Link from "next/link";
import { Brain, Ear, Eye, Wifi } from "lucide-react";
import { useDisability } from "@/lib/hooks/use-disability";

export function DisabilityBanner() {
  const { isVisuallyImpaired, isHearingImpaired, isCognitive, isLowBandwidth, hasAnyDisability } = useDisability();

  if (!hasAnyDisability) return null;

  const messages = {
    visual: {
      title: "Audio-First Experience Active",
      description: "TTS narration and high contrast mode are enabled for you.",
      Icon: Eye,
    },
    hearing: {
      title: "Visual-First Experience Active",
      description: "Captions and text-based learning are prioritized for you.",
      Icon: Ear,
    },
    cognitive: {
      title: "Simplified Experience Active",
      description: "Dyslexia-friendly font and simplified content are enabled.",
      Icon: Brain,
    },
    bandwidth: {
      title: "Offline-Ready Mode Active",
      description: "Content is optimized for low-bandwidth access.",
      Icon: Wifi,
    },
  };

  const active = isVisuallyImpaired
    ? messages.visual
    : isHearingImpaired
      ? messages.hearing
      : isCognitive
        ? messages.cognitive
        : messages.bandwidth;

  const { Icon } = active;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border bg-primary/5 border-primary/20">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{active.title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{active.description}</p>
      </div>
      <Link href="/settings" className="text-xs text-primary hover:underline whitespace-nowrap shrink-0">
        Customize →
      </Link>
    </div>
  );
}
