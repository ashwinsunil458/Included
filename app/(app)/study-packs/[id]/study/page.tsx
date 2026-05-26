"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  X,
  Volume2,
  RotateCcw,
  Check,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Brain,
  Trophy,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  appendStudyRating,
  buildStudyFlashcards,
  clearStudyRatings,
  readStudyRatings,
  studyDeckSignature,
  type StudyFlashcard,
  type StudyRating,
} from "@/lib/study-deck";
import type { Adaptation, Section } from "@/types/database";

type Difficulty = StudyRating;

export default function StudySessionPage() {
  const params = useParams();
  const documentId = params.id as string;

  const [flashcards, setFlashcards] = useState<StudyFlashcard[]>([]);
  const [deckSignature, setDeckSignature] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [results, setResults] = useState<Record<number, Difficulty>>({});
  const [sessionComplete, setSessionComplete] = useState(false);
  const [studyTime, setStudyTime] = useState(0);

  useEffect(() => {
    async function fetchData() {
      try {
        const [docRes, secRes, adaptRes] = await Promise.all([
          fetch(`/api/documents/${documentId}`),
          fetch(`/api/documents/${documentId}/sections`),
          fetch(`/api/documents/${documentId}/adaptations?level=standard`),
        ]);

        if (docRes.ok) {
          await docRes.json();
        }

        let sections: Section[] = [];
        if (secRes.ok) {
          const { sections: secList } = (await secRes.json()) as { sections: Section[] };
          sections = secList ?? [];
        }

        let adaptations: Adaptation[] = [];
        if (adaptRes.ok) {
          const { adaptations: list } = (await adaptRes.json()) as { adaptations: Adaptation[] };
          adaptations = list ?? [];
        }

        const cards = buildStudyFlashcards(sections, adaptations);
        const sig = studyDeckSignature(cards);
        setDeckSignature(sig);
        setFlashcards(cards);
        setCurrentIndex(0);
        setIsFlipped(false);
        setResults(readStudyRatings(documentId, sig) ?? {});
        setSessionComplete(false);
        setStudyTime(0);
      } catch {
        toast.error("Failed to load study session");
      } finally {
        setLoading(false);
      }
    }
    void fetchData();
  }, [documentId]);

  const currentCard = flashcards[currentIndex];
  const reviewedCount = Object.keys(results).length;
  const learningProgress =
    flashcards.length > 0 ? (reviewedCount / flashcards.length) * 100 : 0;

  useEffect(() => {
    const interval = setInterval(() => {
      if (!sessionComplete && flashcards.length > 0) {
        setStudyTime((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionComplete, flashcards.length]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleDifficulty = (difficulty: Difficulty) => {
    if (flashcards.length === 0 || !deckSignature) return;
    setResults((prev) => ({ ...prev, [currentIndex]: difficulty }));
    appendStudyRating(documentId, deckSignature, currentIndex, difficulty);

    if (currentIndex < flashcards.length - 1) {
      setIsFlipped(false);
      window.setTimeout(() => {
        setCurrentIndex((i) => Math.min(i + 1, flashcards.length - 1));
      }, 200);
    } else {
      setSessionComplete(true);
    }
  };

  const handleFlip = useCallback(() => {
    setIsFlipped((f) => !f);
  }, []);

  const getStats = () => {
    const values = Object.values(results);
    return {
      easy: values.filter((v) => v === "easy").length,
      good: values.filter((v) => v === "good").length,
      hard: values.filter((v) => v === "hard").length,
      again: values.filter((v) => v === "again").length,
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!loading && flashcards.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 gap-4 text-center">
        <p className="text-foreground font-medium">No study content yet</p>
        <p className="text-sm text-muted-foreground max-w-md">
          Go to Adapt page first to generate study notes and glossary
        </p>
        <Button asChild>
          <Link href={`/adapt/${documentId}`}>Open Adapt</Link>
        </Button>
        <Link href={`/study-packs/${documentId}`}>
          <Button variant="outline">Back to Study Pack</Button>
        </Link>
      </div>
    );
  }

  if (sessionComplete) {
    const stats = getStats();
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg w-full"
        >
          <Card>
            <CardContent className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
                className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-6"
              >
                <Trophy className="h-10 w-10 text-primary" />
              </motion.div>

              <h2 className="text-2xl font-bold text-foreground">Session Complete!</h2>
              <p className="text-muted-foreground mt-2">
                Great job! You&apos;ve reviewed all {flashcards.length} cards.
              </p>

              <div className="grid grid-cols-2 gap-4 mt-8">
                <div className="p-4 rounded-xl bg-muted/50">
                  <Clock className="h-5 w-5 text-primary mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{formatTime(studyTime)}</p>
                  <p className="text-sm text-muted-foreground">Study Time</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50">
                  <Brain className="h-5 w-5 text-primary mx-auto mb-2" />
                  <p className="text-2xl font-bold text-foreground">{flashcards.length}</p>
                  <p className="text-sm text-muted-foreground">Cards Reviewed</p>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-xl bg-muted/50">
                <h3 className="font-medium text-foreground mb-3">Performance Breakdown</h3>
                <div className="flex justify-center gap-4">
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                      <span className="text-green-600 font-bold">{stats.easy}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Easy</p>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto">
                      <span className="text-blue-600 font-bold">{stats.good}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Good</p>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full bg-yellow-500/10 flex items-center justify-center mx-auto">
                      <span className="text-yellow-600 font-bold">{stats.hard}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Hard</p>
                  </div>
                  <div className="text-center">
                    <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
                      <span className="text-red-600 font-bold">{stats.again}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Again</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 mt-8">
                <Button
                  onClick={() => {
                    clearStudyRatings(documentId);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                    setResults({});
                    setSessionComplete(false);
                    setStudyTime(0);
                  }}
                  className="gap-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  Study Again
                </Button>
                <Link href={`/study-packs/${documentId}`}>
                  <Button variant="outline" className="w-full gap-2">
                    Back to Study Pack
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-14 px-4">
          <Link href={`/study-packs/${documentId}`}>
            <Button variant="ghost" size="icon">
              <X className="h-5 w-5" />
            </Button>
          </Link>

          <div className="flex items-center gap-4 flex-1 max-w-md mx-8">
            <span className="text-sm text-muted-foreground">
              {currentIndex + 1} / {flashcards.length}
            </span>
            <Progress value={learningProgress} className="flex-1 h-2" />
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            {formatTime(studyTime)}
          </div>
        </div>
      </header>

      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] p-6">
        <div className="w-full max-w-2xl">
          <div
            className="relative perspective-1000 cursor-pointer mb-8"
            onClick={handleFlip}
            style={{ perspective: "1000px" }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentIndex}-${isFlipped}`}
                initial={{ rotateY: isFlipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: isFlipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <Card
                  className={cn(
                    "min-h-[300px] flex items-center justify-center",
                    isFlipped ? "bg-primary/5 border-primary/20" : "bg-card",
                  )}
                >
                  <CardContent className="p-8 text-center w-full">
                    {!isFlipped ? (
                      <>
                        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-4">Question</p>
                        {currentCard.type === "term" ? (
                          <Badge variant="secondary" className="mb-3 text-xs font-normal">
                            Glossary Term
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="mb-3 text-xs font-normal">
                            Key Concept
                          </Badge>
                        )}
                        <p className="text-2xl font-semibold text-foreground">{currentCard.front}</p>
                        <p className="text-sm text-muted-foreground mt-8">Tap to reveal answer</p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs uppercase tracking-wider text-primary mb-4">Answer</p>
                        {currentCard.type === "term" ? (
                          <Badge variant="secondary" className="mb-3 text-xs font-normal">
                            Glossary Term
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="mb-3 text-xs font-normal">
                            Key Concept
                          </Badge>
                        )}
                        <p className="text-xl text-foreground whitespace-pre-line leading-relaxed">{currentCard.back}</p>
                      </>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button variant="ghost" size="icon">
              <Volume2 className="h-5 w-5" />
            </Button>
          </div>

          <AnimatePresence>
            {isFlipped && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="mt-8"
              >
                <p className="text-center text-sm text-muted-foreground mb-4">How well did you know this?</p>
                <div className="grid grid-cols-4 gap-3">
                  <Button
                    variant="outline"
                    className="flex-col h-auto py-4 border-red-500/30 hover:bg-red-500/10 hover:border-red-500/50"
                    onClick={() => handleDifficulty("again")}
                  >
                    <RotateCcw className="h-5 w-5 text-red-500 mb-1" />
                    <span className="text-red-600 font-medium">Again</span>
                    <span className="text-xs text-muted-foreground">{"<1m"}</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-col h-auto py-4 border-yellow-500/30 hover:bg-yellow-500/10 hover:border-yellow-500/50"
                    onClick={() => handleDifficulty("hard")}
                  >
                    <ThumbsDown className="h-5 w-5 text-yellow-500 mb-1" />
                    <span className="text-yellow-600 font-medium">Hard</span>
                    <span className="text-xs text-muted-foreground">6m</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-col h-auto py-4 border-blue-500/30 hover:bg-blue-500/10 hover:border-blue-500/50"
                    onClick={() => handleDifficulty("good")}
                  >
                    <Check className="h-5 w-5 text-blue-500 mb-1" />
                    <span className="text-blue-600 font-medium">Good</span>
                    <span className="text-xs text-muted-foreground">10m</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-col h-auto py-4 border-green-500/30 hover:bg-green-500/10 hover:border-green-500/50"
                    onClick={() => handleDifficulty("easy")}
                  >
                    <ThumbsUp className="h-5 w-5 text-green-500 mb-1" />
                    <span className="text-green-600 font-medium">Easy</span>
                    <span className="text-xs text-muted-foreground">4d</span>
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">Space</kbd> to flip,{" "}
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">1-4</kbd> to rate
          </p>
        </div>
      </main>
    </div>
  );
}
