"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Upload,
  Library,
  Settings,
  User,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Bell,
  Moon,
  Sun,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@teispace/next-themes";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
  { href: "/upload", icon: Upload, label: "Upload" },
  { href: "/library", icon: Library, label: "Library" },
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/account", icon: User, label: "Account" },
];

const bottomNavItems = [{ href: "/help", icon: HelpCircle, label: "Help" }];

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userInitials, setUserInitials] = useState("U");

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled || !user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled) return;

      const email = user.email ?? (profile?.email as string | undefined) ?? "";
      const name =
        (typeof profile?.full_name === "string" && profile.full_name.trim()) ||
        email.split("@")[0] ||
        "User";

      const parts = name.trim().split(/\s+/).filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
          : (name.trim()[0] ?? email[0] ?? "U").toUpperCase();

      setUserName(name);
      setUserEmail(email);
      setUserInitials(initials.slice(0, 2));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside
      role="navigation"
      aria-label="Main navigation"
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-card border-r border-border transition-all duration-300",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-border">
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Logo size="sm" href="/dashboard" />
              </motion.div>
            )}
          </AnimatePresence>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="h-8 w-8"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Quick Actions */}
        <div className="p-4 space-y-2">
          <Button
            className={cn("w-full justify-start gap-3", isCollapsed && "justify-center px-0")}
            size={isCollapsed ? "icon" : "default"}
            asChild
          >
            <Link href="/upload" aria-label={isCollapsed ? "Upload document" : undefined}>
              <Plus className="h-4 w-4" />
              {!isCollapsed && <span>Upload Document</span>}
            </Link>
          </Button>
          <Button
            variant="outline"
            className={cn("w-full justify-start gap-3", isCollapsed && "justify-center px-0")}
            size={isCollapsed ? "icon" : "default"}
            type="button"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
            {!isCollapsed && <span>Search</span>}
          </Button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 p-4" aria-label="Primary pages">
          <ul className="space-y-1 list-none p-0 m-0" role="list">
            {navItems.map((item) => {
              const isActive =
                hasMounted &&
                (pathname === item.href ||
                  pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <li key={item.href} role="listitem">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors relative",
                      isCollapsed && "justify-center px-0",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full"
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                    <Icon className="h-5 w-5 flex-shrink-0" aria-hidden />
                    {!isCollapsed && (
                      <span className="font-medium">{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom Navigation */}
        <div className="p-4 border-t border-border">
          <ul className="space-y-1 list-none p-0 m-0" role="list">
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                hasMounted &&
                (pathname === item.href ||
                  pathname.startsWith(`${item.href}/`));
              return (
                <li key={item.href} role="listitem">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                      isCollapsed && "justify-center px-0",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" aria-hidden />
                    {!isCollapsed && (
                      <span className="font-medium">{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors w-full",
              isCollapsed && "justify-center px-0",
              "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            aria-label={hasMounted && theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {hasMounted && theme === "dark" ? (
              <Sun className="h-5 w-5 flex-shrink-0" />
            ) : (
              <Moon className="h-5 w-5 flex-shrink-0" />
            )}
            {!isCollapsed && (
              <span className="font-medium">
                {hasMounted && theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            )}
          </button>
        </div>

        {/* User Profile */}
        <div className="p-4 border-t border-border">
          <div
            className={cn(
              "flex items-center gap-3",
              isCollapsed && "justify-center"
            )}
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
              {userInitials}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {userName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {userEmail}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

export function TopBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const runSearch = () => {
    const q = query.trim();
    if (q) {
      router.push(`/library?search=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header
      role="banner"
      className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-30"
    >
      <div className="flex items-center justify-between h-full px-6">
        <div className="flex-1">
          <form
            className="relative max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
          >
            <button
              type="submit"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0 border-0 bg-transparent cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents, study packs..."
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-muted border-0 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </form>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="relative" type="button" aria-label="Notifications">
            <Bell className="h-5 w-5" aria-hidden />
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" aria-hidden />
          </Button>
          <Button variant="ghost" size="icon" type="button" aria-label="Help">
            <HelpCircle className="h-5 w-5" aria-hidden />
          </Button>
        </div>
      </div>
    </header>
  );
}
