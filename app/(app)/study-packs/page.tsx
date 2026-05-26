"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Plus,
  Search,
  FolderOpen,
  Brain,
  Sparkles,
  Clock,
  MoreHorizontal,
  Play,
  Pencil,
  Trash2,
  Share2,
  Copy,
  Filter,
  SortDesc,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, relativeTime } from "@/lib/utils";
import type { Document } from "@/types/database";

const GRADIENT_HEADERS = [
  "from-blue-500 to-cyan-500",
  "from-yellow-500 to-orange-500",
  "from-purple-500 to-pink-500",
  "from-green-500 to-emerald-500",
  "from-red-500 to-rose-500",
  "from-indigo-500 to-violet-500",
] as const;

type DisplayItem = {
  id: string;
  title: string;
  description: string;
  sections: number;
  status: Document["status"];
  lastStudied: string;
  filename: string;
  cards: number;
  mastered: number;
  color: string;
  tags: string[];
  source: string;
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function StudyPacksPage() {
  const pathname = usePathname();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("recent");

  useEffect(() => {
    function handleFocus() {
      setRefreshKey((k) => k + 1);
    }
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await fetch(`/api/documents?_=${refreshKey}`);
        if (!res.ok) throw new Error("Failed");
        const { documents: list } = (await res.json()) as { documents: Document[] };
        setDocuments(list ?? []);
      } catch {
        setDocuments((prev) => {
          if (prev.length === 0) {
            toast.error("Failed to load documents");
          }
          return prev;
        });
      } finally {
        setLoading(false);
      }
    }
    void fetchData();
  }, [pathname, refreshKey]);

  const displayItems: DisplayItem[] = useMemo(
    () =>
      documents.map((doc, index) => {
        const cards = Math.max(1, doc.total_sections ?? 0);
        const processed = Math.min(doc.processed_sections ?? 0, cards);
        const tags: string[] = [];
        if (doc.file_type) tags.push(doc.file_type.toUpperCase());
        tags.push(doc.status.replace(/_/g, " "));
        return {
          id: doc.id,
          title: doc.title || doc.filename,
          description: `${doc.total_sections} sections`,
          sections: doc.total_sections,
          status: doc.status,
          lastStudied: relativeTime(doc.updated_at),
          filename: doc.filename,
          cards,
          mastered: processed,
          color: GRADIENT_HEADERS[index % GRADIENT_HEADERS.length],
          tags,
          source: doc.filename,
        };
      }),
    [documents],
  );

  const filtered = displayItems.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  const sortedFiltered = [...filtered].sort((a, b) => {
    if (sortBy === "progress") {
      return b.mastered / b.cards - a.mastered / a.cards;
    }
    if (sortBy === "title") {
      return a.title.localeCompare(b.title);
    }
    const aDoc = documents.find((d) => d.id === a.id);
    const bDoc = documents.find((d) => d.id === b.id);
    const aTime = aDoc?.updated_at ? new Date(aDoc.updated_at).getTime() : 0;
    const bTime = bDoc?.updated_at ? new Date(bDoc.updated_at).getTime() : 0;
    return bTime - aTime;
  });

  async function handleDeleteDocument(id: string) {
    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success("Document removed");
    } catch {
      toast.error("Failed to delete");
    }
  }

  const totalSectionCount = documents.reduce((acc, d) => acc + (d.total_sections ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Study Packs</h1>
          <p className="text-muted-foreground mt-1">
            {documents.length} study packs, {totalSectionCount} total cards
          </p>
        </div>
        <Link href="/upload">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Study Pack
          </Button>
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search study packs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-40">
            <SortDesc className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="title">Title A-Z</SelectItem>
            <SelectItem value="progress">Progress</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!loading && documents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold text-foreground">No documents yet</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md">
              Upload a document to create study packs
            </p>
            <Button className="mt-6" asChild>
              <Link href="/upload">Upload</Link>
            </Button>
          </CardContent>
        </Card>
      ) : loading && documents.length === 0 ? (
        <div className="grid grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-24 w-full rounded-none" />
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-2 w-full mt-4" />
                <Skeleton className="h-8 w-full mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-3 gap-6"
        >
          {/* Create New Card */}
          <motion.div variants={item}>
            <Link href="/upload">
              <Card className="h-full border-dashed border-2 hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer">
                <CardContent className="flex flex-col items-center justify-center h-full min-h-[280px] text-center">
                  <div className="p-4 rounded-full bg-primary/10 mb-4">
                    <Plus className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground">Create New Study Pack</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Generate from document or create manually
                  </p>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          {/* Study Pack Cards */}
          {sortedFiltered.map((pack) => (
            <motion.div key={pack.id} variants={item}>
              <Card className="group relative overflow-hidden hover:shadow-lg transition-all">
                {/* Gradient Header */}
                <div className={cn("h-24 bg-gradient-to-br relative", pack.color)}>
                  <div className="absolute inset-0 bg-black/10" />
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="secondary" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Pencil className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Share2 className="h-4 w-4 mr-2" />
                          Share
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={(e) => {
                            e.preventDefault();
                            void handleDeleteDocument(pack.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <Badge className="bg-white/90 text-foreground hover:bg-white/90">
                      <Brain className="h-3 w-3 mr-1" />
                      {pack.cards} cards
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-4">
                  <Link href={`/study-packs/${pack.id}`}>
                    <h3 className="font-semibold text-foreground hover:text-primary transition-colors">
                      {pack.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{pack.description}</p>

                  {/* Progress */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Mastery</span>
                      <span className="font-medium text-foreground">
                        {Math.round((pack.mastered / pack.cards) * 100)}%
                      </span>
                    </div>
                    <Progress value={(pack.mastered / pack.cards) * 100} className="h-2" />
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {pack.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border gap-2">
                    <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0">
                      <Clock className="h-3 w-3" />
                      {pack.lastStudied}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={`/study-packs/${pack.id}/quiz`}>
                        <Button size="sm" variant="outline" className="gap-1">
                          Quiz
                        </Button>
                      </Link>
                      <Link href={`/study-packs/${pack.id}/study`}>
                        <Button size="sm" className="gap-1">
                          <Play className="h-4 w-4" />
                          Study
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* AI Suggestions */}
      <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-primary/10">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">AI Recommendations</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Based on your reading history, we can generate study packs from your recent documents.
              </p>
              <div className="flex items-center gap-3 mt-4">
                <Badge variant="outline" className="bg-background">
                  Data Structures Handbook
                </Badge>
                <Badge variant="outline" className="bg-background">
                  Cloud Architecture Patterns
                </Badge>
                <Link href="/upload">
                  <Button size="sm" variant="outline">
                    Generate Now
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
