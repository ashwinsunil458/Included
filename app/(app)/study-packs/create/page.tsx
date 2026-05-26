"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Circle, Loader2, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { Document, ReadingLevel, Section } from "@/types/database";

const STEPS = [
  "Loading document sections",
  "Generating study notes",
  "Creating glossary",
  "Generating quiz questions",
  "Assembling study pack",
  "Complete!",
] as const;

const LEVELS: { id: ReadingLevel; label: string }[] = [
  { id: "basic", label: "Basic" },
  { id: "standard", label: "Standard" },
  { id: "advanced", label: "Advanced" },
];

function CreateStudyPackInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const docFromQuery = searchParams.get("doc");

  const [selectedDocId, setSelectedDocId] = useState<string | null>(docFromQuery);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [document, setDocument] = useState<Document | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<ReadingLevel[]>(["standard"]);
  const [includeQuiz, setIncludeQuiz] = useState(true);
  const [questionCount, setQuestionCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [complete, setComplete] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (docFromQuery) setSelectedDocId(docFromQuery);
  }, [docFromQuery]);

  useEffect(() => {
    async function loadDocumentsList() {
      try {
        const res = await fetch("/api/documents");
        if (!res.ok) return;
        const { documents: list } = (await res.json()) as { documents: Document[] };
        setDocuments(list ?? []);
      } catch {
        toast.error("Failed to load documents");
      }
    }
    void loadDocumentsList();
  }, []);

  const docId = selectedDocId;

  useEffect(() => {
    async function loadDoc() {
      if (!docId) {
        setDocument(null);
        setSections([]);
        return;
      }
      try {
        const [docRes, secRes] = await Promise.all([
          fetch(`/api/documents/${docId}`),
          fetch(`/api/documents/${docId}/sections`),
        ]);
        if (docRes.ok) {
          const { document: d } = (await docRes.json()) as { document: Document };
          setDocument(d);
        }
        if (secRes.ok) {
          const { sections: s } = (await secRes.json()) as { sections: Section[] };
          setSections(s ?? []);
        }
      } catch {
        toast.error("Failed to load document");
      }
    }
    void loadDoc();
  }, [docId]);

  const toggleLevel = useCallback((level: ReadingLevel) => {
    setSelectedLevels((prev) => {
      if (prev.includes(level)) {
        const next = prev.filter((l) => l !== level);
        return next.length > 0 ? next : ["standard"];
      }
      return [...prev, level];
    });
  }, []);

  async function handleGenerate() {
    if (!docId) {
      toast.error("Select a document first");
      return;
    }
    const primaryLevel = selectedLevels[0] ?? "standard";

    setGenerating(true);
    setComplete(false);
    setProgress(20);
    setActiveStep(1);

    try {
      const quizRes = await fetch(`/api/documents/${docId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_count: questionCount,
          use_simplified: true,
          level: primaryLevel,
        }),
      });
      if (!quizRes.ok) throw new Error("Quiz generation failed");

      setProgress(60);
      setActiveStep(4);

      const packRes = await fetch(`/api/documents/${docId}/study-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          levels: selectedLevels,
          include_quiz: includeQuiz,
        }),
      });
      if (!packRes.ok) throw new Error("Study pack failed");

      setProgress(100);
      setActiveStep(STEPS.length - 1);
      setComplete(true);
      toast.success("Study pack ready");

      window.setTimeout(() => {
        router.push(`/study-packs/${docId}`);
      }, 1500);
    } catch {
      toast.error("Generation failed");
      setProgress(0);
      setActiveStep(0);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-4">
        <Link href="/study-packs">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Create Study Pack</h1>
          <p className="text-muted-foreground mt-1">
            Generate notes, glossary, and optional quiz from a document.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!docFromQuery && (
            <div className="space-y-2">
              <Label>Select document</Label>
              <Select
                value={selectedDocId ?? ""}
                onValueChange={(v) => setSelectedDocId(v || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a document…" />
                </SelectTrigger>
                <SelectContent>
                  {documents.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.title || d.filename}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {document && (
            <div className="rounded-lg border border-border p-4 bg-muted/30">
              <p className="font-medium text-foreground">{document.title || document.filename}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {sections.length} section{sections.length === 1 ? "" : "s"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label>Reading levels</Label>
            <div className="flex flex-wrap gap-3">
              {LEVELS.map(({ id, label }) => (
                <label
                  key={id}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer text-sm",
                    selectedLevels.includes(id)
                      ? "border-primary bg-primary/5"
                      : "border-border",
                  )}
                >
                  <input
                    type="checkbox"
                    className="rounded border-input"
                    checked={selectedLevels.includes(id)}
                    onChange={() => toggleLevel(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="include-quiz">Include quiz</Label>
            <Switch id="include-quiz" checked={includeQuiz} onCheckedChange={setIncludeQuiz} />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between">
              <Label>Question count</Label>
              <span className="text-sm text-muted-foreground">{questionCount}</span>
            </div>
            <Slider
              value={[questionCount]}
              onValueChange={(v) => setQuestionCount(v[0] ?? 10)}
              min={5}
              max={20}
              step={1}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={progress} className="h-2" />
          <ul className="space-y-2">
            {STEPS.map((label, i) => {
              const done = complete || (generating && i < activeStep);
              const active = generating && i === activeStep;
              return (
                <li key={label} className="flex items-center gap-3 text-sm">
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                  ) : active ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                  <span className={cn(active ? "text-foreground font-medium" : "text-muted-foreground")}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {complete ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <Sparkles className="h-10 w-10 text-primary" />
            <p className="font-semibold text-foreground">Study pack generated successfully.</p>
            <Button asChild>
              <Link href={docId ? `/study-packs/${docId}` : "/study-packs"}>View Study Pack</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button
          className="w-full"
          size="lg"
          disabled={generating || !docId}
          onClick={() => void handleGenerate()}
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating…
            </>
          ) : (
            "Generate Study Pack"
          )}
        </Button>
      )}
    </div>
  );
}

export default function CreateStudyPackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[40vh] text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      }
    >
      <CreateStudyPackInner />
    </Suspense>
  );
}
