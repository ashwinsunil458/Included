"use client";

import type { ComponentType, KeyboardEvent, RefObject } from "react";
import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Wand2,
  Languages,
  Captions,
  Volume2,
  Package,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface DocTabBarProps {
  documentId: string;
}

type TabDef = {
  label: string;
  icon: ComponentType<{ className?: string }>;
  resolveHref: (documentId: string) => string;
  /** Match pathname for “active” when URL shape differs from resolveHref */
  isActive?: (pathname: string, documentId: string) => boolean;
};

const tabs: TabDef[] = [
  {
    label: "Read",
    icon: BookOpen,
    resolveHref: (id) => `/read/${id}`,
    isActive: (pathname, id) =>
      pathname === `/read/${id}` || pathname.startsWith(`/read/${id}/`),
  },
  {
    label: "Adaptation",
    icon: Wand2,
    resolveHref: (id) => `/adapt/${id}`,
    isActive: (pathname, id) =>
      pathname === `/adapt/${id}` || pathname.startsWith(`/adapt/${id}/`),
  },
  {
    label: "Translation",
    icon: Languages,
    resolveHref: (id) => `/translate/${id}`,
    isActive: (pathname, id) =>
      pathname === `/translate/${id}` || pathname.startsWith(`/translate/${id}/`),
  },
  {
    label: "Captions",
    icon: Captions,
    resolveHref: () => "/captions",
    isActive: (pathname) =>
      pathname === "/captions" || pathname.startsWith("/captions/"),
  },
  {
    label: "TTS",
    icon: Volume2,
    resolveHref: () => "/text-to-speech",
    isActive: (pathname) =>
      pathname === "/text-to-speech" || pathname.startsWith("/text-to-speech/"),
  },
  {
    label: "Study Packs",
    icon: Package,
    resolveHref: (id) => `/study-packs/${id}`,
    isActive: (pathname, id) => pathname.startsWith(`/study-packs/${id}`),
  },
  {
    label: "Quizzes",
    icon: HelpCircle,
    resolveHref: (id) => `/study-packs/${id}/quiz`,
    isActive: (pathname, id) => pathname.startsWith(`/study-packs/${id}/quiz`),
  },
];

function handleTabKeyDown(
  e: KeyboardEvent<HTMLAnchorElement>,
  tabListRef: RefObject<HTMLDivElement | null>,
) {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  e.preventDefault();
  const root = tabListRef.current;
  if (!root) return;
  const tabEls = root.querySelectorAll<HTMLElement>('[role="tab"]');
  const currentIndex = Array.from(tabEls).indexOf(e.currentTarget);
  if (e.key === "ArrowRight") {
    tabEls[currentIndex + 1]?.focus();
  } else {
    tabEls[currentIndex - 1]?.focus();
  }
}

export function DocTabBar({ documentId }: DocTabBarProps) {
  const pathname = usePathname();
  const tabListRef = useRef<HTMLDivElement>(null);

  return (
    <div className="border-b border-border bg-background">
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Document sections"
        className="-mb-px flex gap-1 overflow-x-auto pb-px scrollbar-thin"
      >
        {tabs.map((tab) => {
          const href = tab.resolveHref(documentId);
          const active = tab.isActive
            ? tab.isActive(pathname, documentId)
            : pathname === href || pathname.startsWith(`${href}/`);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.label}
              href={href}
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onKeyDown={(e) => handleTabKeyDown(e, tabListRef)}
              className={cn(
                "flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
