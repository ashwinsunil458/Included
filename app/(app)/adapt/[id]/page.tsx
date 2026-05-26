"use client";

import { useState, useEffect, useMemo, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Wand2,
  Sparkles,
  Loader2,
  Check,
  ChevronDown,
  Eye,
  BookOpen,
  GraduationCap,
  Baby,
  Layers,
  RefreshCw,
  Save,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type {
  Adaptation,
  Document,
  GlossaryTerm,
  ReadingLevel,
  Section,
  StudyNotes,
} from "@/types/database";

const readingLevels = [
  {
    id: "basic",
    label: "Basic",
    icon: Baby,
    description: "Simple words, short sentences",
    grade: "Simple",
  },
  {
    id: "standard",
    label: "Standard",
    icon: BookOpen,
    description: "Clear, accessible language",
    grade: "Standard",
  },
  {
    id: "advanced",
    label: "Advanced",
    icon: GraduationCap,
    description: "Academic vocabulary preserved",
    grade: "Advanced",
  },
] satisfies Array<{
  id: ReadingLevel;
  label: string;
  icon: typeof Baby;
  description: string;
  grade: string;
}>;

const adaptationOptions = [
  {
    id: "simplify",
    label: "Simplify Language",
    description: "Replace complex words with simpler alternatives",
    enabled: true,
  },
  {
    id: "sentences",
    label: "Shorten Sentences",
    description: "Break long sentences into smaller chunks",
    enabled: true,
  },
  {
    id: "definitions",
    label: "Add Definitions",
    description: "Include inline definitions for technical terms",
    enabled: false,
  },
  {
    id: "summaries",
    label: "Add Summaries",
    description: "Include paragraph summaries",
    enabled: false,
  },
  {
    id: "examples",
    label: "Add Examples",
    description: "Include real-world examples for concepts",
    enabled: true,
  },
  {
    id: "visuals",
    label: "Suggest Visuals",
    description: "Recommend diagrams and images",
    enabled: false,
  },
];

export default function AdaptPage() {
  const params = useParams();
  const documentId = params.id as string;
  const [selectedLevel, setSelectedLevel] = useState<ReadingLevel>("standard");
  const [options, setOptions] = useState(adaptationOptions);
  const [isAdapting, setIsAdapting] = useState(false);
  const [adaptationProgress, setAdaptationProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showComparison, setShowComparison] = useState(true);
  const [document, setDocument] = useState<Document | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [adaptations, setAdaptations] = useState<Record<string, Adaptation>>({});
  const [studyNotes, setStudyNotes] = useState<StudyNotes | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [showStudyNotes, setShowStudyNotes] = useState(true);
  const [generatedImages, setGeneratedImages] = useState<
    { placeholder: string; prompt: string; url: string }[]
  >([]);
  const [generatingImages, setGeneratingImages] = useState(false);

  const currentSection = sections[currentSectionIndex];
  const originalText = currentSection?.raw_text || "";

  const adaptRequestOptions = useMemo(
    () => ({
      simplify_language: options.find((o) => o.id === "simplify")?.enabled ?? true,
      shorten_sentences: options.find((o) => o.id === "sentences")?.enabled ?? true,
      add_definitions: options.find((o) => o.id === "definitions")?.enabled ?? false,
      add_summaries: options.find((o) => o.id === "summaries")?.enabled ?? false,
      add_examples: options.find((o) => o.id === "examples")?.enabled ?? true,
      suggest_visuals: options.find((o) => o.id === "visuals")?.enabled ?? false,
    }),
    [options],
  );

  const adaptationCacheKey = currentSection
    ? `${currentSection.id}_${selectedLevel}_${JSON.stringify(adaptRequestOptions)}`
    : "";

  const currentAdaptation = adaptationCacheKey
    ? adaptations[adaptationCacheKey]
    : null;
  const adaptedText = currentAdaptation?.simplified_text || "";
  const documentTitle = document?.title || document?.filename || "Document";

  useEffect(() => {
    async function fetchData() {
      try {
        const [docRes, secRes] = await Promise.all([
          fetch(`/api/documents/${documentId}`),
          fetch(`/api/documents/${documentId}/sections`),
        ]);

        if (docRes.ok) {
          const { document } = (await docRes.json()) as { document: Document };
          setDocument(document);
        }

        if (secRes.ok) {
          const { sections } = (await secRes.json()) as { sections: Section[] };
          setSections(sections);
        }
      } finally {
        setLoadingData(false);
      }
    }

    fetchData();
  }, [documentId]);

  useEffect(() => {
    setStudyNotes(currentAdaptation?.study_notes ?? null);
    setIsComplete(Boolean(currentAdaptation));
  }, [currentAdaptation]);

  useEffect(() => {
    setGeneratedImages([]);
  }, [adaptationCacheKey]);

  const handleExport = () => {
    if (!adaptedText) {
      toast.error("No adapted content to export");
      return;
    }

    const section = sections[currentSectionIndex];
    const notes = currentAdaptation?.study_notes ?? studyNotes;
    const content = `ADAPTED DOCUMENT
Document: ${document?.title || "Untitled"}
Reading Level: ${selectedLevel}
Generated: ${new Date().toLocaleDateString()}

ORIGINAL TEXT:
${section?.raw_text || ""}

ADAPTED TEXT:
${adaptedText}

${
  notes
    ? `
STUDY NOTES:
Summary: ${notes.summary}

Key Points:
${notes.key_points.map((p) => `• ${p}`).join("\n")}

Glossary:
${notes.glossary.map((g) => `${g.term}: ${g.definition}`).join("\n")}
`
    : ""
}`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement("a");
    a.href = url;
    const baseName = (document?.filename || document?.title || "document").replace(
      /[^\w\-]+/g,
      "_",
    );
    a.download = `adapted_${baseName}_${selectedLevel}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported successfully");
  };

  const handleGenerateImages = async () => {
    const textToProcess =
      (typeof currentAdaptation?.simplified_text === "string"
        ? currentAdaptation.simplified_text
        : null) ??
      adaptedText ??
      "";

    if (!textToProcess.trim()) {
      toast.error("No adapted text found");
      return;
    }

    const section = sections[currentSectionIndex];
    if (!section) return;

    console.log("adaptedText being sent:", textToProcess);
    console.log("VISUAL markers found:", textToProcess.match(/\[VISUAL[^\]]*\]/gi));
    console.log("Text to process (preview):", textToProcess.slice(0, 300));

    setGeneratingImages(true);
    try {
      const res = await fetch(`/api/sections/${section.id}/generate-images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adapted_text: textToProcess,
          level: selectedLevel,
        }),
      });

      const data = (await res.json()) as {
        images?: { placeholder: string; prompt: string; url: string }[];
        message?: string;
        error?: string;
        debug?: { text_length?: number; fallback_found?: string[] };
        failures?: { reason: string }[];
        total_attempted?: number;
        total_succeeded?: number;
      };
      console.log("[page] API response:", data);

      if (!res.ok) {
        throw new Error(data.error || "Image generation failed");
      }

      const images = data.images ?? [];

      if (images.length === 0) {
        if (data.message === "No visuals to generate") {
          toast.info(
            'No visual markers found. Make sure "Suggest Visuals" is ON and re-adapt the section first.',
          );
        } else {
          const reason = data.failures?.[0]?.reason ?? "Check terminal for details";
          if (data.failures?.length) {
            console.warn("[page] Failed images:", data.failures);
          }
          toast.error(`Image generation failed: ${reason}`);
        }
        return;
      }

      if (data.failures?.length) {
        console.warn("[page] Failed images:", data.failures);
        toast.warning(`Some images failed: ${data.failures[0].reason}`);
      }

      setGeneratedImages(images);
      toast.success(`Generated ${images.length} image${images.length > 1 ? "s" : ""}!`);
    } catch (err) {
      console.error("Generate images error:", err);
      toast.error(err instanceof Error ? err.message : "Image generation failed");
    } finally {
      setGeneratingImages(false);
    }
  };

  function renderAdaptedContent(text: string): ReactNode {
    if (generatedImages.length === 0) {
      return (
        <p className="whitespace-pre-line leading-relaxed text-foreground">{text}</p>
      );
    }

    let remaining = text;
    const parts: ReactNode[] = [];
    let keyIndex = 0;

    for (const image of generatedImages) {
      const idx = remaining.indexOf(image.placeholder);
      if (idx === -1) continue;

      if (idx > 0) {
        parts.push(
          <p
            key={`t-${keyIndex++}`}
            className="whitespace-pre-line leading-relaxed text-foreground mb-4"
          >
            {remaining.slice(0, idx)}
          </p>,
        );
      }

      parts.push(
        <div
          key={`i-${keyIndex++}`}
          className="my-6 rounded-xl overflow-hidden border border-border"
        >
          <img
            src={image.url}
            alt={image.prompt}
            className="w-full max-h-80 object-contain bg-white"
          />
          <p className="text-xs text-muted-foreground text-center py-2 px-4 bg-muted/30">
            AI Generated: {image.prompt}
          </p>
        </div>,
      );

      remaining = remaining.slice(idx + image.placeholder.length);
    }

    if (remaining) {
      parts.push(
        <p
          key={`t-${keyIndex++}`}
          className="whitespace-pre-line leading-relaxed text-foreground"
        >
          {remaining}
        </p>,
      );
    }

    return <>{parts}</>;
  }

  const handleAdapt = async () => {
    if (!sections[currentSectionIndex]) return;

    const section = sections[currentSectionIndex];
    const level = selectedLevel as ReadingLevel;
    const cacheKey = `${section.id}_${level}_${JSON.stringify(adaptRequestOptions)}`;

    setIsAdapting(true);
    setAdaptationProgress(0);
    setIsComplete(false);

    try {
      setAdaptationProgress(30);

      const res = await fetch(`/api/sections/${section.id}/adapt`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          level,
          options: adaptRequestOptions,
        }),
      });

      setAdaptationProgress(80);

      const resText = await res.text();
      let payload: { adaptation?: Adaptation; error?: string };
      try {
        payload = JSON.parse(resText) as typeof payload;
      } catch {
        throw new Error(`Adaptation failed (${res.status})`);
      }

      if (!res.ok) {
        throw new Error(payload.error || "Adaptation failed");
      }

      const adaptation = payload.adaptation;
      if (!adaptation) {
        throw new Error("Invalid response from server");
      }

      setAdaptations((prev) => ({
        ...prev,
        [cacheKey]: adaptation,
      }));

      if (adaptation.study_notes) {
        setStudyNotes(adaptation.study_notes);
      }

      setAdaptationProgress(100);
      setIsComplete(true);
      toast.success("Section adapted successfully");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Adaptation failed";
      toast.error(msg);
      setIsAdapting(false);
      setAdaptationProgress(0);
    } finally {
      setIsAdapting(false);
    }
  };

  const goToSection = (index: number) => {
    setCurrentSectionIndex(index);
    setAdaptationProgress(0);
  };

  const toggleOption = (id: string) => {
    setOptions(
      options.map((opt) =>
        opt.id === id ? { ...opt, enabled: !opt.enabled } : opt
      )
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-4">
            <Link href={`/read/${documentId}`}>
              <Button variant="ghost" size="icon" aria-label="Back to read view">
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </Button>
            </Link>
            <div>
              <h1 className="font-semibold text-foreground">
                Adapt Document
              </h1>
              <p className="text-sm text-muted-foreground">
                {documentTitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            {isComplete ? (
              <Link href={`/read/${documentId}`}>
                <Button className="gap-2">
                  <Check className="h-4 w-4" />
                  Saved
                </Button>
              </Link>
            ) : (
              <Button className="gap-2" disabled>
                <Save className="h-4 w-4" />
                Save Adapted Version
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-3 gap-6">
          {/* Settings Panel */}
          <div className="space-y-6">
            {/* Reading Level */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  Target Reading Level
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {readingLevels.map((level) => {
                  const Icon = level.icon;
                  return (
                    <button
                      key={level.id}
                      onClick={() => setSelectedLevel(level.id)}
                      className={cn(
                        "w-full p-3 rounded-xl border-2 text-left transition-all",
                        selectedLevel === level.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "p-2 rounded-lg",
                            selectedLevel === level.id
                              ? "bg-primary/10"
                              : "bg-muted"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-5 w-5",
                              selectedLevel === level.id
                                ? "text-primary"
                                : "text-muted-foreground"
                            )}
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-foreground">
                              {level.label}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {level.grade}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {level.description}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Adaptation Options */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Layers className="h-5 w-5 text-primary" />
                  Adaptation Options
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {options.map((option) => (
                  <div
                    key={option.id}
                    className="flex items-start justify-between gap-4"
                  >
                    <div className="flex-1">
                      <Label className="text-sm font-medium">
                        {option.label}
                      </Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {option.description}
                      </p>
                    </div>
                    <Switch
                      checked={option.enabled}
                      onCheckedChange={() => toggleOption(option.id)}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Adapt + optional image generation */}
            <div className="space-y-2">
              <Button
                className="w-full h-12 text-base gap-2"
                onClick={handleAdapt}
                disabled={isAdapting || loadingData || !currentSection}
              >
                {isAdapting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Adapting...
                  </>
                ) : isComplete ? (
                  <>
                    <RefreshCw className="h-5 w-5" />
                    Re-adapt
                  </>
                ) : (
                  <>
                    <Wand2 className="h-5 w-5" />
                    Adapt Document
                  </>
                )}
              </Button>

              {isComplete && /\[VISUAL[^\]]*\]/i.test(adaptedText) && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full h-11 gap-2"
                  onClick={() => void handleGenerateImages()}
                  disabled={generatingImages || !currentSection}
                >
                  {generatingImages ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      Generating Images...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 shrink-0" />
                      Generate Images
                      <span className="ml-1 text-xs opacity-70">
                        ({(adaptedText.match(/\[VISUAL[^\]]*\]/gi) || []).length} visuals)
                      </span>
                    </>
                  )}
                </Button>
              )}
            </div>

            {isAdapting && (
              <div className="space-y-2">
                <Progress value={adaptationProgress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">
                  Processing page {Math.floor(adaptationProgress / 10)} of 10...
                </p>
              </div>
            )}
          </div>

          {/* Preview Area */}
          <div className="col-span-2">
            <Card className="h-full">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Eye className="h-5 w-5 text-primary" />
                  Preview
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label className="text-sm">Side-by-side</Label>
                  <Switch
                    checked={showComparison}
                    onCheckedChange={setShowComparison}
                  />
                </div>
              </CardHeader>
              <CardContent>
                {sections.length > 1 && (
                  <div className="mb-6 p-4 rounded-xl bg-muted/50 flex items-center justify-between gap-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => goToSection(Math.max(0, currentSectionIndex - 1))}
                      disabled={currentSectionIndex === 0}
                    >
                      Previous
                    </Button>
                    <div className="text-center">
                      <p className="text-sm font-medium text-foreground">
                        Section {currentSectionIndex + 1} of {sections.length}:{" "}
                        {currentSection?.title || "Untitled Section"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        goToSection(
                          Math.min(sections.length - 1, currentSectionIndex + 1),
                        )
                      }
                      disabled={currentSectionIndex === sections.length - 1}
                    >
                      Next
                    </Button>
                  </div>
                )}
                <AnimatePresence mode="wait">
                  {showComparison ? (
                    <motion.div
                      key="comparison"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="grid grid-cols-2 gap-6"
                    >
                      {/* Original */}
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <Badge variant="outline">Original</Badge>
                        </div>
                        <div className="p-6 rounded-xl bg-muted/50 prose prose-sm max-w-none">
                          <p className="text-foreground leading-relaxed">
                            {originalText}
                          </p>
                        </div>
                      </div>

                      {/* Adapted */}
                      <div>
                        <div className="flex items-center gap-2 mb-4">
                          <Badge className="bg-primary/10 text-primary border-primary/20">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Adapted
                          </Badge>
                          <Badge variant="outline">
                            {
                              readingLevels.find((l) => l.id === selectedLevel)
                                ?.label
                            }
                          </Badge>
                        </div>
                        <div className="p-6 rounded-xl bg-primary/5 border border-primary/20 prose prose-sm max-w-none">
                          {isAdapting ? (
                            <div className="flex items-center justify-center py-8">
                              <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                          ) : (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="text-foreground leading-relaxed"
                            >
                              {adaptedText
                                ? renderAdaptedContent(adaptedText)
                                : 'Click "Adapt Document" to generate adapted content for this section.'}
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="single"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <Badge className="bg-primary/10 text-primary border-primary/20">
                          <Sparkles className="h-3 w-3 mr-1" />
                          Adapted Version
                        </Badge>
                        <Badge variant="outline">
                          {
                            readingLevels.find((l) => l.id === selectedLevel)
                              ?.label
                          }
                        </Badge>
                      </div>
                      <div className="p-8 rounded-xl bg-primary/5 border border-primary/20 prose max-w-none">
                        {isAdapting ? (
                          <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          </div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-foreground leading-relaxed text-lg"
                          >
                            {adaptedText
                              ? renderAdaptedContent(adaptedText)
                              : 'Click "Adapt Document" to generate adapted content for this section.'}
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {studyNotes && (
                  <Collapsible
                    open={showStudyNotes}
                    onOpenChange={setShowStudyNotes}
                    className="mt-6"
                  >
                    <Card>
                      <CardHeader>
                        <CollapsibleTrigger asChild>
                          <button className="flex w-full items-center justify-between text-left">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <BookOpen className="h-5 w-5 text-primary" />
                              Study Notes
                            </CardTitle>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition-transform",
                                showStudyNotes && "rotate-180",
                              )}
                            />
                          </button>
                        </CollapsibleTrigger>
                      </CardHeader>
                      <CollapsibleContent>
                        <CardContent className="space-y-4">
                          <div>
                            <h3 className="font-medium text-foreground mb-2">Summary</h3>
                            <p className="text-sm text-muted-foreground">
                              {studyNotes.summary}
                            </p>
                          </div>

                          {studyNotes.key_points.length > 0 && (
                            <div>
                              <h3 className="font-medium text-foreground mb-2">
                                Key Points
                              </h3>
                              <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                                {studyNotes.key_points.map((point) => (
                                  <li key={point}>{point}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {studyNotes.glossary.length > 0 && (
                            <div>
                              <h3 className="font-medium text-foreground mb-2">
                                Glossary
                              </h3>
                              <div className="space-y-3">
                                {studyNotes.glossary.map((item: GlossaryTerm) => (
                                  <div key={item.term}>
                                    <p className="text-sm font-medium text-foreground">
                                      {item.term}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      {item.definition}
                                    </p>
                                    {item.example && (
                                      <p className="text-xs text-muted-foreground mt-1">
                                        Example: {item.example}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                )}

                {isComplete && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3"
                  >
                    <div className="p-2 rounded-full bg-green-500/20">
                      <Check className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        Adaptation Complete
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Section adapted and saved.
                      </p>
                    </div>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
