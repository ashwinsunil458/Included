"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Play,
  Brain,
  Clock,
  TrendingUp,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Volume2,
  Check,
  RotateCcw,
  Loader2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  buildStudyFlashcards,
  readStudyRatings,
  studyDeckSignature,
  type StudyRating,
} from "@/lib/study-deck";
import type { Adaptation, Document, Section, StudyNotes } from "@/types/database";

type FlashcardRow = {
  id: string;
  front: string;
  back: string;
  status: "mastered" | "learning" | "new";
  reviews: number;
  lastReview: string | null;
};

const statusColors = {
  mastered: "text-green-600 bg-green-500/10 border-green-500/20",
  learning: "text-yellow-600 bg-yellow-500/10 border-yellow-500/20",
  new: "text-blue-600 bg-blue-500/10 border-blue-500/20",
};

const statusLabels = {
  mastered: "Mastered",
  learning: "Learning",
  new: "New",
};

export default function StudyPackDetailPage() {
  const params = useParams();
  const pathname = usePathname();
  const documentId = params.id as string;
  const router = useRouter();

  const [document, setDocument] = useState<Document | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [adaptations, setAdaptations] = useState<Adaptation[]>([]);
  const [studyNotes, setStudyNotes] = useState<StudyNotes[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPack, setGeneratingPack] = useState(false);

  const [progressTick, setProgressTick] = useState(0);
  const [ratingByIndex, setRatingByIndex] = useState<Record<number, StudyRating>>({});

  const [selectedTab, setSelectedTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewCard, setPreviewCard] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [docRes, secRes, adaptRes] = await Promise.all([
          fetch(`/api/documents/${documentId}`),
          fetch(`/api/documents/${documentId}/sections`),
          fetch(`/api/documents/${documentId}/adaptations?level=standard`),
        ]);

        if (docRes.ok) {
          const { document: doc } = (await docRes.json()) as { document: Document };
          setDocument(doc);
        }

        if (secRes.ok) {
          const { sections: sec } = (await secRes.json()) as { sections: Section[] };
          setSections(sec ?? []);
        } else {
          setSections([]);
        }

        if (adaptRes.ok) {
          const { adaptations: list } = (await adaptRes.json()) as { adaptations: Adaptation[] };
          const adapts = list ?? [];
          setAdaptations(adapts);

          const allNotes = adapts.filter((a) => a.study_notes).map((a) => a.study_notes as StudyNotes);
          setStudyNotes(allNotes);
        } else {
          setAdaptations([]);
          setStudyNotes([]);
        }
      } catch {
        toast.error("Failed to load study pack");
      } finally {
        setLoading(false);
      }
    }
    void fetchData();
  }, [documentId]);

  const deck = useMemo(() => buildStudyFlashcards(sections, adaptations), [sections, adaptations]);
  const deckSignature = useMemo(() => studyDeckSignature(deck), [deck]);

  useEffect(() => {
    setRatingByIndex(readStudyRatings(documentId, deckSignature) ?? {});
  }, [documentId, deckSignature, progressTick]);

  useEffect(() => {
    const bump = () => setProgressTick((t) => t + 1);
    window.addEventListener("focus", bump);
    return () => window.removeEventListener("focus", bump);
  }, []);

  useEffect(() => {
    setProgressTick((t) => t + 1);
  }, [pathname]);

  async function handleGeneratePack() {
    setGeneratingPack(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/study-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          levels: ["basic", "standard", "advanced"],
          include_quiz: true,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Study pack generated!");
      router.refresh();
    } catch {
      toast.error("Failed to generate pack");
    } finally {
      setGeneratingPack(false);
    }
  }

  async function handleDownload() {
    try {
      const res = await fetch(`/api/documents/${documentId}/study-pack?format=docx`);
      if (!res.ok) {
        if (res.status === 404) {
          toast.error("No saved pack yet — generate one first");
          return;
        }
        throw new Error("Download failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement("a");
      a.href = url;
      const base =
        (document?.filename ?? `study-pack-${documentId}`).replace(/\.[^.]+$/i, "") || `study-pack-${documentId}`;
      a.download = `${base}-study-pack.docx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch {
      toast.error("Download failed");
    }
  }

  const flashcards: FlashcardRow[] = useMemo(
    () =>
      deck.map((card, index) => {
        const r = ratingByIndex[index];
        let status: FlashcardRow["status"] = "new";
        if (r === "easy") status = "mastered";
        else if (r) status = "learning";
        return {
          id: card.id,
          front: card.front,
          back: card.back,
          status,
          reviews: r ? 1 : 0,
          lastReview: null,
        };
      }),
    [deck, ratingByIndex],
  );

  const studyPack = useMemo(() => {
    const title = document?.title || document?.filename || "Study pack";
    const sectionTitles = sections.map((s) => s.title).filter(Boolean) as string[];
    const descriptionParts: string[] = [];
    if (sections.length) {
      descriptionParts.push(
        sectionTitles.length
          ? sectionTitles.slice(0, 3).join(" · ") + (sectionTitles.length > 3 ? "…" : "")
          : `${sections.length} sections`,
      );
    } else {
      descriptionParts.push("No sections yet");
    }
    if (studyNotes.length > 0) {
      descriptionParts.push(`${studyNotes.length} summaries`);
    }
    const firstKey = studyNotes[0]?.key_points?.[0];
    if (firstKey) {
      descriptionParts.push(firstKey);
    }
    const description = descriptionParts.join(" · ");
    const cards = deck.length;
    const safeDen = Math.max(1, cards);
    const mastered = Object.values(ratingByIndex).filter((r) => r === "easy").length;
    const learning = Object.values(ratingByIndex).filter((r) => r && r !== "easy").length;
    const newCards = Math.max(0, cards - mastered - learning);
    const reviewed = mastered + learning;
    const engagedPct = Math.round((reviewed / safeDen) * 100);
    return {
      id: documentId,
      title,
      description,
      cards,
      mastered,
      learning,
      newCards,
      engagedPct,
      lastStudied: "—",
      totalStudyTime: "0h 0m",
      streak: 0,
      safeDen,
    };
  }, [document, documentId, deck, ratingByIndex, sections, studyNotes]);

  const filteredCards = flashcards.filter((card) => {
    const matchesSearch =
      card.front.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.back.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = selectedTab === "all" || card.status === selectedTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/study-packs">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {loading ? "Loading…" : studyPack.title}
            </h1>
            <p className="text-muted-foreground">{studyPack.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <Button
            variant="outline"
            className="gap-2"
            disabled={generatingPack || loading}
            onClick={() => void handleGeneratePack()}
          >
            {generatingPack ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Generate Pack
          </Button>
          <Button variant="outline" className="gap-2" disabled={loading} onClick={() => void handleDownload()}>
            <Download className="h-4 w-4" />
            Download
          </Button>
          <Link href={`/study-packs/${documentId}/quiz`}>
            <Button variant="outline" className="gap-2" disabled={loading}>
              Quiz
            </Button>
          </Link>
          <Link href={`/study-packs/${documentId}/study`}>
            <Button className="gap-2" disabled={loading}>
              <Play className="h-4 w-4" />
              Start Study Session
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Brain className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Cards</p>
                <p className="text-xl font-bold text-foreground">{studyPack.cards}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <Check className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Mastered</p>
                <p className="text-xl font-bold text-foreground">{studyPack.mastered}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Clock className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Study Time</p>
                <p className="text-xl font-bold text-foreground">{studyPack.totalStudyTime}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-500/10">
                <TrendingUp className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Streak</p>
                <p className="text-xl font-bold text-foreground">{studyPack.streak} days</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Overview */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">Learning Progress</h3>
            <span className="text-sm text-muted-foreground">
              {studyPack.engagedPct}% complete
            </span>
          </div>
          <div className="flex gap-1 h-4 rounded-full overflow-hidden">
            <div
              className="bg-green-500 transition-all"
              style={{
                width: `${(studyPack.mastered / studyPack.safeDen) * 100}%`,
              }}
            />
            <div
              className="bg-yellow-500 transition-all"
              style={{
                width: `${(studyPack.learning / studyPack.safeDen) * 100}%`,
              }}
            />
            <div
              className="bg-blue-500 transition-all"
              style={{
                width: `${(studyPack.newCards / studyPack.safeDen) * 100}%`,
              }}
            />
          </div>
          <div className="flex items-center gap-6 mt-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm text-muted-foreground">Mastered ({studyPack.mastered})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-sm text-muted-foreground">Learning ({studyPack.learning})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm text-muted-foreground">New ({studyPack.newCards})</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Flashcards</CardTitle>
          <div className="flex items-center gap-4">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search cards..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList>
              <TabsTrigger value="all">All ({flashcards.length})</TabsTrigger>
              <TabsTrigger value="mastered">Mastered ({flashcards.filter((c) => c.status === "mastered").length})</TabsTrigger>
              <TabsTrigger value="learning">Learning ({flashcards.filter((c) => c.status === "learning").length})</TabsTrigger>
              <TabsTrigger value="new">New ({flashcards.filter((c) => c.status === "new").length})</TabsTrigger>
            </TabsList>

            <div className="mt-4 space-y-2">
              {filteredCards.map((card, index) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group"
                >
                  <div
                    className={cn(
                      "p-4 rounded-xl border transition-all cursor-pointer",
                      previewCard === card.id ? "bg-primary/5 border-primary/20" : "hover:bg-muted/50",
                    )}
                    onClick={() => setPreviewCard(previewCard === card.id ? null : card.id)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className={statusColors[card.status as keyof typeof statusColors]}>
                            {statusLabels[card.status as keyof typeof statusLabels]}
                          </Badge>
                          {card.reviews > 0 && (
                            <span className="text-xs text-muted-foreground">Reviewed {card.reviews} times</span>
                          )}
                        </div>
                        <p className="font-medium text-foreground">{card.front}</p>

                        <AnimatePresence>
                          {previewCard === card.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-4 pt-4 border-t border-border"
                            >
                              <p className="text-sm text-muted-foreground mb-2">Answer:</p>
                              <p className="text-foreground whitespace-pre-line">{card.back}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Volume2 className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <RotateCcw className="h-4 w-4 mr-2" />
                              Reset Progress
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
