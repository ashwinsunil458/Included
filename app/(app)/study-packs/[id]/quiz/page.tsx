"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  X,
  Check,
  Clock,
  Trophy,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Quiz, QuizQuestion } from "@/types/database";

function getCorrectOptionIndex(q: QuizQuestion): number {
  return q.options.findIndex((o) => o.id === q.correct_answer);
}

function isFillBlankCorrect(q: QuizQuestion, answer: string): boolean {
  return (
    answer.trim().toLowerCase() === (q.correct_answer ?? "").trim().toLowerCase()
  );
}

export default function QuizPage() {
  const params = useParams();
  const documentId = params.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState(0);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [quizComplete, setQuizComplete] = useState(false);
  const [quizTime, setQuizTime] = useState(0);
  const [fillBlankDraft, setFillBlankDraft] = useState("");
  const attemptPostedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;

  const questions = quiz?.questions ?? [];
  const currentQuestion = questions[currentIndex];
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

  useEffect(() => {
    async function fetchQuiz() {
      try {
        const res = await fetch(`/api/documents/${documentId}/quiz`);
        if (res.ok) {
          const data = (await res.json()) as { quiz: Quiz | null };
          if (data.quiz) setQuiz(data.quiz);
        }
      } finally {
        setLoading(false);
      }
    }
    void fetchQuiz();
  }, [documentId]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!quizComplete && questions.length > 0) {
        setQuizTime((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [quizComplete, questions.length]);

  const handleGenerateQuiz = useCallback(async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_count: 10 }),
      });
      if (!res.ok) throw new Error("Failed");
      const { quiz: q } = (await res.json()) as { quiz: Quiz };
      setQuiz(q);
      setCurrentIndex(0);
      setSelectedIndex(null);
      setHasAnswered(false);
      setAnswers({});
      setScore(0);
      setQuizComplete(false);
      attemptPostedRef.current = false;
      toast.success("Quiz generated!");
    } catch {
      toast.error("Failed to generate quiz");
    } finally {
      setGenerating(false);
    }
  }, [documentId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const postAttempt = useCallback(async () => {
    if (!quiz || attemptPostedRef.current || questions.length === 0) return;
    const latest = answersRef.current;
    const computedScore = questions.reduce((acc, q) => {
      const a = latest[q.id];
      if (a == null || a === "") return acc;
      if (q.type === "fill_blank") {
        return acc + (isFillBlankCorrect(q, a) ? 1 : 0);
      }
      return acc + (a === q.correct_answer ? 1 : 0);
    }, 0);
    try {
      const res = await fetch(`/api/documents/${documentId}/quiz/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quiz_id: quiz.id,
          score: computedScore,
          total: questions.length,
          answers: latest,
        }),
      });
      if (res.ok) attemptPostedRef.current = true;
    } catch {
      /* non-blocking */
    }
  }, [documentId, quiz, questions]);

  const handleSelectOption = (index: number) => {
    if (!currentQuestion || hasAnswered) return;
    if (currentQuestion.type === "fill_blank") return;

    const opt = currentQuestion.options[index];
    if (!opt) return;

    setSelectedIndex(index);
    setHasAnswered(true);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.id }));

    const correctIdx = getCorrectOptionIndex(currentQuestion);
    if (correctIdx === index) {
      setScore((s) => s + 1);
    }
  };

  const handleFillBlankSubmit = () => {
    if (!currentQuestion || currentQuestion.type !== "fill_blank" || hasAnswered) return;
    const trimmed = fillBlankDraft.trim();
    setHasAnswered(true);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: trimmed }));
    if (isFillBlankCorrect(currentQuestion, trimmed)) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedIndex(null);
      setHasAnswered(false);
      setFillBlankDraft("");
    } else {
      await postAttempt();
      setQuizComplete(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setHasAnswered(false);
    setScore(0);
    setQuizComplete(false);
    setQuizTime(0);
    setAnswers({});
    setFillBlankDraft("");
    attemptPostedRef.current = false;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!quiz || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 gap-4">
        <p className="text-muted-foreground text-center">No quiz yet for this document</p>
        <Button disabled={generating} onClick={() => void handleGenerateQuiz()} className="gap-2">
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Generate Quiz
        </Button>
        <Link href={`/study-packs/${documentId}`}>
          <Button variant="outline">Back to Study Pack</Button>
        </Link>
      </div>
    );
  }

  if (quizComplete) {
    const percentage = Math.round((score / questions.length) * 100);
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
                className={cn(
                  "w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6",
                  percentage >= 80 ? "bg-green-500/10" : percentage >= 60 ? "bg-yellow-500/10" : "bg-red-500/10",
                )}
              >
                <Trophy
                  className={cn(
                    "h-12 w-12",
                    percentage >= 80 ? "text-green-500" : percentage >= 60 ? "text-yellow-500" : "text-red-500",
                  )}
                />
              </motion.div>

              <h2 className="text-2xl font-bold text-foreground">Quiz Complete!</h2>
              <p className="text-muted-foreground mt-2">
                {percentage >= 80
                  ? "Excellent work! You've mastered this material."
                  : percentage >= 60
                    ? "Good job! Keep practicing to improve."
                    : "Keep studying! Review the material and try again."}
              </p>

              <div className="mt-8">
                <div className="text-6xl font-bold text-foreground">{percentage}%</div>
                <p className="text-muted-foreground mt-2">
                  {score} out of {questions.length} correct
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8">
                <div className="p-4 rounded-xl bg-muted/50">
                  <Clock className="h-5 w-5 text-primary mx-auto mb-2" />
                  <p className="text-xl font-bold text-foreground">{formatTime(quizTime)}</p>
                  <p className="text-sm text-muted-foreground">Time Taken</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50">
                  <Sparkles className="h-5 w-5 text-primary mx-auto mb-2" />
                  <p className="text-xl font-bold text-foreground">
                    {questions.length > 0 ? Math.round(quizTime / questions.length) : 0}s
                  </p>
                  <p className="text-sm text-muted-foreground">Avg per Question</p>
                </div>
              </div>

              <div className="flex flex-col gap-2 mt-8">
                <Button onClick={handleRestart} className="gap-2">
                  <RotateCcw className="h-4 w-4" />
                  Try Again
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

  const correctIdx = currentQuestion ? getCorrectOptionIndex(currentQuestion) : -1;
  const isFillBlank = currentQuestion?.type === "fill_blank";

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
              {currentIndex + 1} / {questions.length}
            </span>
            <Progress value={progress} className="flex-1 h-2" />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-green-600 font-medium">{score}</span>
              <span className="text-muted-foreground">correct</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatTime(quizTime)}
            </div>
          </div>
        </div>
      </header>

      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] p-6">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <Card className="mb-6">
                <CardContent className="p-8">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-4">
                    Question {currentIndex + 1}
                  </p>
                  <h2 className="text-xl font-semibold text-foreground">{currentQuestion?.question}</h2>
                </CardContent>
              </Card>

              {isFillBlank ? (
                <div className="space-y-3">
                  <Input
                    placeholder="Your answer"
                    value={fillBlankDraft}
                    onChange={(e) => setFillBlankDraft(e.target.value)}
                    disabled={hasAnswered}
                    className="h-12"
                  />
                  {!hasAnswered && (
                    <Button className="w-full" onClick={handleFillBlankSubmit} disabled={!fillBlankDraft.trim()}>
                      Submit answer
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {currentQuestion?.options.map((option, index) => {
                    const isSelected = selectedIndex === index;
                    const isCorrect = index === correctIdx;
                    const showResult = hasAnswered;

                    return (
                      <motion.button
                        key={option.id}
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => handleSelectOption(index)}
                        disabled={hasAnswered}
                        className={cn(
                          "w-full p-4 rounded-xl border-2 text-left transition-all",
                          !showResult && !isSelected && "border-border hover:border-primary/50 hover:bg-primary/5",
                          !showResult && isSelected && "border-primary bg-primary/5",
                          showResult && isCorrect && "border-green-500 bg-green-500/10",
                          showResult && isSelected && !isCorrect && "border-red-500 bg-red-500/10",
                          showResult && !isSelected && !isCorrect && "opacity-50",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                                !showResult && "bg-muted",
                                showResult && isCorrect && "bg-green-500 text-white",
                                showResult && isSelected && !isCorrect && "bg-red-500 text-white",
                              )}
                            >
                              {String.fromCharCode(65 + index)}
                            </span>
                            <span className="text-foreground">{option.text}</span>
                          </div>
                          {showResult && isCorrect && <Check className="h-5 w-5 text-green-500" />}
                          {showResult && isSelected && !isCorrect && <X className="h-5 w-5 text-red-500" />}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              <AnimatePresence>
                {hasAnswered && currentQuestion && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6"
                  >
                    <Card
                      className={cn(
                        "border-2",
                        isFillBlank
                          ? isFillBlankCorrect(currentQuestion, answers[currentQuestion.id] ?? "")
                            ? "border-green-500/30 bg-green-500/5"
                            : "border-yellow-500/30 bg-yellow-500/5"
                          : selectedIndex === correctIdx
                            ? "border-green-500/30 bg-green-500/5"
                            : "border-yellow-500/30 bg-yellow-500/5",
                      )}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div
                            className={cn(
                              "p-2 rounded-lg",
                              isFillBlank
                                ? isFillBlankCorrect(currentQuestion, answers[currentQuestion.id] ?? "")
                                  ? "bg-green-500/10"
                                  : "bg-yellow-500/10"
                                : selectedIndex === correctIdx
                                  ? "bg-green-500/10"
                                  : "bg-yellow-500/10",
                            )}
                          >
                            <Sparkles
                              className={cn(
                                "h-5 w-5",
                                isFillBlank
                                  ? isFillBlankCorrect(currentQuestion, answers[currentQuestion.id] ?? "")
                                    ? "text-green-500"
                                    : "text-yellow-500"
                                  : selectedIndex === correctIdx
                                    ? "text-green-500"
                                    : "text-yellow-500",
                              )}
                            />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">
                              {isFillBlank
                                ? isFillBlankCorrect(currentQuestion, answers[currentQuestion.id] ?? "")
                                  ? "Correct!"
                                  : "Not quite right"
                                : selectedIndex === correctIdx
                                  ? "Correct!"
                                  : "Not quite right"}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">{currentQuestion.explanation}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Button className="w-full mt-4" onClick={() => void handleNext()}>
                      {currentIndex < questions.length - 1 ? "Next Question" : "See Results"}
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
