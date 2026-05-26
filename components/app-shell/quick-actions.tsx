"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  BookOpen,
  Brain,
  Captions,
  Download,
  Languages,
  type LucideIcon,
  Volume2,
  Wand2,
} from "lucide-react";
import { useDisability } from "@/lib/hooks/use-disability";

type QuickAction = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  priority: number;
};

export function QuickActions({ firstReadyDocumentId }: { firstReadyDocumentId: string | null }) {
  const { isVisuallyImpaired, isHearingImpaired, isCognitive, isLowBandwidth } = useDisability();

  const docId = firstReadyDocumentId;

  const topActions = useMemo(() => {
    const actions: QuickAction[] = [];

    if (isVisuallyImpaired) {
      actions.push({
        title: "Listen to Document",
        description: "Audio narration of your content",
        href: docId ? "/text-to-speech" : "/library",
        icon: Volume2,
        priority: 1,
      });
      actions.push({
        title: "Read with High Contrast",
        description: "Optimized reading experience",
        href: docId ? `/read/${docId}` : "/library",
        icon: BookOpen,
        priority: 2,
      });
    }

    if (isHearingImpaired) {
      actions.push({
        title: "Generate Captions",
        description: "Convert audio to text captions",
        href: "/captions",
        icon: Captions,
        priority: 1,
      });
      actions.push({
        title: "Read Document",
        description: "Text-based learning materials",
        href: docId ? `/read/${docId}` : "/library",
        icon: BookOpen,
        priority: 2,
      });
    }

    if (isCognitive) {
      actions.push({
        title: "Simplified Reading",
        description: "Easy-to-read version of your content",
        href: docId ? `/adapt/${docId}` : "/library",
        icon: Wand2,
        priority: 1,
      });
      actions.push({
        title: "Study Flashcards",
        description: "Learn with bite-sized cards",
        href: docId ? `/study-packs/${docId}/study` : "/library",
        icon: Brain,
        priority: 2,
      });
    }

    if (isLowBandwidth) {
      actions.push({
        title: "Download Study Pack",
        description: "Save content for offline use",
        href: docId ? `/study-packs/${docId}` : "/library",
        icon: Download,
        priority: 1,
      });
    }

    if (actions.length < 3) {
      const defaults: QuickAction[] = [
        {
          title: "Text Adaptation",
          description: "Simplify content for better comprehension",
          href: docId ? `/adapt/${docId}` : "/library",
          icon: Wand2,
          priority: 10,
        },
        {
          title: "Translation",
          description: "Translate content to multiple languages",
          href: docId ? `/translate/${docId}` : "/library",
          icon: Languages,
          priority: 11,
        },
        {
          title: "Audio Captions",
          description: "Convert speech to text with timestamps",
          href: "/captions",
          icon: Captions,
          priority: 12,
        },
      ];

      for (const d of defaults) {
        if (actions.length < 3 && !actions.find((a) => a.href === d.href)) {
          actions.push(d);
        }
      }
    }

    return actions.sort((a, b) => a.priority - b.priority).slice(0, 3);
  }, [docId, isCognitive, isHearingImpaired, isLowBandwidth, isVisuallyImpaired]);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {topActions.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={`${action.priority}-${action.title}`}
            href={action.href}
            className="group rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/30"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="font-semibold text-foreground leading-tight">{action.title}</h3>
                <p className="text-sm text-muted-foreground leading-snug">{action.description}</p>
                <span className="inline-block text-xs font-medium text-primary pt-1">Get Started →</span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
