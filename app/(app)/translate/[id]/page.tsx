"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Languages,
  ArrowRightLeft,
  Loader2,
  Check,
  Volume2,
  Copy,
  Download,
  Save,
  Globe,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Document, Section, Translation } from "@/types/database";

export default function TranslatePage() {
  const params = useParams();
  const documentId = params.id as string;
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLanguage, setTargetLanguage] = useState("lv");
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [document, setDocument] = useState<Document | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [languages, setLanguages] = useState<{ code: string; name: string }[]>([]);
  const [translating, setTranslating] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, string>>({});

  const currentSection = sections[currentSectionIndex];
  const originalText = currentSection?.raw_text || "";
  const documentTitle = document?.title || document?.filename || "Document";

  useEffect(() => {
    async function fetchData() {
      const [docRes, secRes, langRes] = await Promise.all([
        fetch(`/api/documents/${documentId}`),
        fetch(`/api/documents/${documentId}/sections`),
        fetch("/api/languages"),
      ]);

      if (docRes.ok) {
        const { document } = (await docRes.json()) as { document: Document };
        setDocument(document);
      }

      if (secRes.ok) {
        const { sections } = (await secRes.json()) as { sections: Section[] };
        setSections(sections);
      }

      if (langRes.ok) {
        const { languages } = (await langRes.json()) as {
          languages: { code: string; name: string }[];
        };
        setLanguages(languages);
      }
    }

    fetchData();
  }, [documentId]);

  useEffect(() => {
    if (!currentSection) {
      setTranslation(null);
      setIsComplete(false);
      return;
    }

    const cacheKey = `${currentSection.id}_${targetLanguage}`;
    setTranslation(translations[cacheKey] ?? null);
    setIsComplete(Boolean(translations[cacheKey]));
  }, [currentSection, targetLanguage, translations]);

  const handleTranslate = async () => {
    if (!sections[currentSectionIndex]) return;

    const section = sections[currentSectionIndex];
    const cacheKey = `${section.id}_${targetLanguage}`;

    if (translations[cacheKey]) {
      setTranslation(translations[cacheKey]);
      setIsComplete(true);
      return;
    }

    setTranslating(true);
    setProgress(0);
    setIsComplete(false);

    try {
      setProgress(30);

      const res = await fetch(`/api/sections/${section.id}/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          target_language: targetLanguage,
        }),
      });

      setProgress(80);

      if (!res.ok) throw new Error("Translation failed");

      const { translation } = (await res.json()) as { translation: Translation };
      const text = translation.translated_text;

      setTranslation(text);
      setTranslations((prev) => ({
        ...prev,
        [cacheKey]: text,
      }));
      setProgress(100);
      setIsComplete(true);
      toast.success("Translation complete");
    } catch {
      toast.error("Translation failed");
    } finally {
      setTranslating(false);
    }
  };

  const swapLanguages = () => {
    const temp = sourceLang;
    setSourceLang(targetLanguage);
    setTargetLanguage(temp);
  };

  const changeSection = (index: number) => {
    const nextSection = sections[index];
    setCurrentSectionIndex(index);
    setProgress(0);
    setIsComplete(false);

    if (!nextSection) {
      setTranslation(null);
      return;
    }

    const cacheKey = `${nextSection.id}_${targetLanguage}`;
    setTranslation(translations[cacheKey] ?? null);
    setIsComplete(Boolean(translations[cacheKey]));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-4">
            <Link href={`/read/${documentId}`}>
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="font-semibold text-foreground">
                Translate Document
              </h1>
              <p className="text-sm text-muted-foreground">
                {documentTitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button className="gap-2" disabled={!isComplete}>
              <Save className="h-4 w-4" />
              Save Translation
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {/* Language Selector */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-center gap-4">
              <div className="flex-1 max-w-xs">
                <label className="text-sm text-muted-foreground mb-2 block">
                  Source Language
                </label>
                <Select value={sourceLang} onValueChange={setSourceLang}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code}>
                        <span className="flex items-center gap-2">
                          <span>{lang.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                size="icon"
                className="mt-6 rounded-full"
                onClick={swapLanguages}
              >
                <ArrowRightLeft className="h-4 w-4" />
              </Button>

              <div className="flex-1 max-w-xs">
                <label className="text-sm text-muted-foreground mb-2 block">
                  Target Language
                </label>
                <Select value={targetLanguage} onValueChange={setTargetLanguage}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((lang) => (
                      <SelectItem key={lang.code} value={lang.code}>
                        <span className="flex items-center gap-2">
                          <span>{lang.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-center mt-6">
              <Button
                className="px-8 h-12 text-base gap-2"
                onClick={handleTranslate}
                disabled={translating || !currentSection}
              >
                {translating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Translating...
                  </>
                ) : (
                  <>
                    <Languages className="h-5 w-5" />
                    Translate Document
                  </>
                )}
              </Button>
            </div>

            {translating && (
              <div className="mt-4 max-w-md mx-auto space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">
                  Translating section {currentSectionIndex + 1} of {sections.length}...
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {sections.length > 1 && (
          <Card className="mb-6">
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => changeSection(Math.max(0, currentSectionIndex - 1))}
                disabled={currentSectionIndex === 0}
              >
                Previous
              </Button>
              <p className="text-sm font-medium text-foreground text-center">
                Section {currentSectionIndex + 1} of {sections.length}:{" "}
                {currentSection?.title || "Untitled Section"}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  changeSection(Math.min(sections.length - 1, currentSectionIndex + 1))
                }
                disabled={currentSectionIndex === sections.length - 1}
              >
                Next
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Translation Preview */}
        <div className="grid grid-cols-2 gap-6">
          {/* Original */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="text-2xl">
                  <Globe className="h-6 w-6" />
                </span>
                Original
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Volume2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="p-6 rounded-xl bg-muted/50 min-h-[300px]">
                <p className="text-foreground leading-relaxed whitespace-pre-line">
                  {originalText}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Translation */}
          <Card className={cn(isComplete && "ring-2 ring-primary/20")}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="text-2xl">
                  <Globe className="h-6 w-6" />
                </span>
                Translation
                {isComplete && (
                  <Badge className="bg-primary/10 text-primary border-primary/20">
                    <Sparkles className="h-3 w-3 mr-1" />
                    AI Translated
                  </Badge>
                )}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Volume2 className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div
                className={cn(
                  "p-6 rounded-xl min-h-[300px] transition-colors",
                  isComplete
                    ? "bg-primary/5 border border-primary/20"
                    : "bg-muted/50"
                )}
              >
                <AnimatePresence mode="wait">
                  {translating ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-center h-full min-h-[250px]"
                    >
                      <div className="text-center space-y-4">
                        <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                        <p className="text-muted-foreground">
                          Translating to{" "}
                          {languages.find((l) => l.code === targetLanguage)?.name}
                          ...
                        </p>
                      </div>
                    </motion.div>
                  ) : isComplete ? (
                    <motion.p
                      key="translated"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-foreground leading-relaxed whitespace-pre-line"
                    >
                      {translation || ""}
                    </motion.p>
                  ) : (
                    <motion.div
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center justify-center h-full min-h-[250px]"
                    >
                      <div className="text-center space-y-2">
                        <Globe className="h-12 w-12 text-muted-foreground/50 mx-auto" />
                        <p className="text-muted-foreground">
                          Click translate to see the result
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </CardContent>
          </Card>
        </div>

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
                Translation Complete
              </p>
              <p className="text-sm text-muted-foreground">
                Section {currentSectionIndex + 1} translated to{" "}
                {languages.find((l) => l.code === targetLanguage)?.name}
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
