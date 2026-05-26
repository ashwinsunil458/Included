"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Settings2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Bookmark,
  BookmarkPlus,
  Highlighter,
  MessageSquare,
  Languages,
  Wand2,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Type,
  AlignLeft,
  AlignCenter,
  AlignJustify,
  Moon,
  Sun,
  Maximize2,
  Minimize2,
  List,
  X,
  Check,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useDisability } from "@/lib/hooks/use-disability";
import { Waveform } from "@/components/decorative/waveform";
import type { Document, Section } from "@/types/database";

const fontOptions = [
  { id: "default", label: "Default", className: "font-sans" },
  { id: "serif", label: "Serif", className: "font-serif" },
  { id: "mono", label: "Mono", className: "font-mono" },
  { id: "dyslexic", label: "OpenDyslexic", className: "font-sans" },
];

const colorThemes = [
  { id: "default", label: "Default", bg: "bg-background", text: "text-foreground" },
  { id: "sepia", label: "Sepia", bg: "bg-amber-50 dark:bg-amber-950", text: "text-amber-950 dark:text-amber-100" },
  { id: "night", label: "Night", bg: "bg-slate-900", text: "text-slate-100" },
  { id: "contrast", label: "High Contrast", bg: "bg-black", text: "text-yellow-300" },
];

export default function ReadViewPage() {
  const params = useParams();
  const documentId = params.id as string;
  const [currentChapter, setCurrentChapter] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [fontSize, setFontSize] = useState(18);
  const [lineHeight, setLineHeight] = useState(1.8);
  const [selectedFont, setSelectedFont] = useState("default");
  const [selectedTheme, setSelectedTheme] = useState("default");
  const [textAlign, setTextAlign] = useState<"left" | "center" | "justify">("left");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTOC, setShowTOC] = useState(false);
  const [wordSpacing, setWordSpacing] = useState(0);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [rulerEnabled, setRulerEnabled] = useState(false);
  const [rulerPosition, setRulerPosition] = useState(50);
  const [highlightedText, setHighlightedText] = useState<string[]>([]);
  const [showAdaptPanel, setShowAdaptPanel] = useState(false);
  const [document, setDocument] = useState<Document | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  
  const contentRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  /** Cleared while we intentionally drop `src` (unmount / chapter change); browsers fire `error` for empty src. */
  const intentionalAudioResetRef = useRef(false);
  /** TTS load path attaches its own error listener and shows a toast; avoid duplicate global handling. */
  const ttsLoadInProgressRef = useRef(false);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const activeTtsPromiseRef = useRef<{
    key: string;
    promise: Promise<boolean>;
  } | null>(null);
  const disabilityReaderDefaultsAppliedRef = useRef(false);
  const hearingTipShownRef = useRef(false);
  const cognitiveTipDocRef = useRef<string | null>(null);
  const isMutedRef = useRef(isMuted);
  const chapter = sections[currentChapter];
  const documentTitle = document?.title || document?.filename || "Document";
  const sectionTitle = chapter?.title || `Section ${currentChapter + 1}`;
  const sectionContent = chapter?.raw_text || "";
  const theme = colorThemes.find((t) => t.id === selectedTheme) || colorThemes[0];
  const font = fontOptions.find((f) => f.id === selectedFont) || fontOptions[0];

  const prefersReducedMotion = useReducedMotion();
  const {
    isVisuallyImpaired,
    isHearingImpaired,
    isCognitive,
    isLowBandwidth,
    defaults,
    hasAnyDisability,
  } = useDisability();
  const shouldReduceMotion =
    Boolean(prefersReducedMotion) || isLowBandwidth || Boolean(defaults.motion_reduction);
  const readerMotionTransition = { duration: shouldReduceMotion ? 0 : 0.3 };
  const tocMotionTransition = { duration: shouldReduceMotion ? 0 : 0.2 };

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  function base64ToObjectUrl(base64: string, mime: string): string {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  }

  /** Browsers differ on which events fire for short blob/MP3; `canplaythrough` alone can hang. */
  function loadAudioSource(
    audio: HTMLAudioElement,
    src: string,
    muted: boolean,
    timeoutMs = 20_000,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        audio.removeEventListener("loadeddata", onReady);
        audio.removeEventListener("canplay", onReady);
        audio.removeEventListener("canplaythrough", onReady);
        audio.removeEventListener("error", onErr);
        window.clearTimeout(timer);
      };
      const settle = (ok: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (ok) resolve();
        else reject(new Error("Audio failed to load"));
      };
      const onReady = () => settle(true);
      const onErr = () => settle(false);
      const timer = window.setTimeout(() => {
        if (audio.error) settle(false);
        else if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) settle(true);
        else settle(false);
      }, timeoutMs);

      audio.addEventListener("loadeddata", onReady);
      audio.addEventListener("canplay", onReady);
      audio.addEventListener("canplaythrough", onReady);
      audio.addEventListener("error", onErr);

      audio.muted = muted;
      audio.volume = 1;
      audio.src = src;
      audio.load();

      if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        settle(true);
      }
    });
  }

  function clearAudioElementForReuse() {
    const audio = audioRef.current;
    if (!audio) return;
    intentionalAudioResetRef.current = true;
    try {
      audio.pause();
      audio.removeAttribute("src");
      if (audioObjectUrlRef.current) {
        URL.revokeObjectURL(audioObjectUrlRef.current);
        audioObjectUrlRef.current = null;
      }
      audio.load();
    } finally {
      window.setTimeout(() => {
        intentionalAudioResetRef.current = false;
      }, 0);
    }
  }

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const docRes = await fetch(`/api/documents/${documentId}`);

        if (!docRes.ok) {
          throw new Error("Document not found");
        }

        const { document } = (await docRes.json()) as { document: Document };
        setDocument(document);

        const secRes = await fetch(`/api/documents/${documentId}/sections`);

        if (!secRes.ok) {
          throw new Error("Failed to load sections");
        }

        const { sections } = (await secRes.json()) as { sections: Section[] };
        setSections(sections);
        setCurrentChapter(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load document");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [documentId]);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setAudioCurrentTime(audio.currentTime);
    };
    const handleLoadedMetadata = () => {
      setAudioDuration(audio.duration);
    };
    const handleCanPlayThrough = () => {};
    const handleEnded = () => {
      setIsPlaying(false);
      setAudioCurrentTime(0);
    };
    const handleError = () => {
      if (intentionalAudioResetRef.current || ttsLoadInProgressRef.current) {
        return;
      }
      const mediaErr = audio.error;
      const srcPreview = (audio.currentSrc || audio.src || "").slice(0, 120);
      console.error(
        "[ReadView] Audio error",
        mediaErr
          ? `code=${mediaErr.code} message=${mediaErr.message}`
          : "no MediaError",
        `networkState=${audio.networkState} readyState=${audio.readyState}`,
        `src=${srcPreview || "(empty)"}`
      );
      setIsPlaying(false);
      toast.error("Audio playback error");
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplaythrough", handleCanPlayThrough);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      intentionalAudioResetRef.current = true;
      audio.pause();
      audio.removeAttribute("src");
      if (audioObjectUrlRef.current) {
        URL.revokeObjectURL(audioObjectUrlRef.current);
        audioObjectUrlRef.current = null;
      }
      audio.load();
      audioRef.current = null;
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplaythrough", handleCanPlayThrough);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  useEffect(() => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    clearAudioElementForReuse();
    setIsPlaying(false);
    setAudioUrl(null);
    setAudioCurrentTime(0);
    setAudioDuration(0);
  }, [currentChapter]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    disabilityReaderDefaultsAppliedRef.current = false;
  }, [documentId]);

  useEffect(() => {
    if (disabilityReaderDefaultsAppliedRef.current) return;
    if (!isVisuallyImpaired && !isCognitive && !isLowBandwidth) return;

    if (isVisuallyImpaired) {
      setFontSize(22);
      setSelectedTheme("contrast");
      setLineHeight(2.0);
    }

    if (isCognitive) {
      setFontSize(20);
      setLineHeight(2.2);
      setWordSpacing(4);
      setLetterSpacing(1);
      setSelectedFont("dyslexic");
      setFocusMode(true);
    }

    disabilityReaderDefaultsAppliedRef.current = true;
  }, [documentId, isVisuallyImpaired, isCognitive, isLowBandwidth]);

  useEffect(() => {
    if (sections.length === 0) return;
    if (!isCognitive || defaults.reading_level !== "basic") return;
    if (cognitiveTipDocRef.current === documentId) return;
    cognitiveTipDocRef.current = documentId;
    toast.info(
      "Tip: Basic reading level is recommended for you. Go to Adapt to simplify this section.",
      { duration: 5000 },
    );
  }, [sections.length, isCognitive, defaults.reading_level, documentId]);

  useEffect(() => {
    if (!isHearingImpaired || hearingTipShownRef.current) return;
    hearingTipShownRef.current = true;
    toast.info("Tip: Use the Captions tab to generate text transcriptions.", { duration: 5000 });
  }, [isHearingImpaired]);

  function isAbortError(e: unknown): boolean {
    return (
      (e instanceof DOMException && e.name === "AbortError") ||
      (e instanceof Error && e.name === "AbortError")
    );
  }

  async function loadSectionAudio(opts?: { silent?: boolean }): Promise<boolean> {
    const section = sections[currentChapter];
    if (!section?.id) return false;

    const key = `${section.id}:${playbackSpeed}`;
    const inFlight = activeTtsPromiseRef.current;
    if (inFlight?.key === key) {
      if (!opts?.silent) setAudioLoading(true);
      try {
        return await inFlight.promise;
      } finally {
        if (!opts?.silent) setAudioLoading(false);
      }
    }

    ttsAbortRef.current?.abort();
    const ac = new AbortController();
    ttsAbortRef.current = ac;

    const innerPromise = (async (): Promise<boolean> => {
      if (!opts?.silent) setAudioLoading(true);
      ttsLoadInProgressRef.current = true;
      try {
        const res = await fetch(`/api/sections/${section.id}/tts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            speed: playbackSpeed,
          }),
          signal: ac.signal,
        });

        const resText = await res.text();
        let payload: {
          audio_url?: string;
          audio_base64?: string;
          content_type?: string;
          error?: string;
        };
        try {
          payload = JSON.parse(resText) as typeof payload;
        } catch {
          throw new Error(`Could not generate audio (${res.status})`);
        }

        if (!res.ok) {
          const detail =
            typeof payload.error === "string" && payload.error.trim()
              ? payload.error.trim()
              : `Could not generate audio (${res.status})`;
          throw new Error(detail);
        }

        const { audio_url, audio_base64, content_type } = payload as {
          audio_url: string;
          audio_base64?: string;
          content_type?: string;
        };
        if (!audio_url) {
          throw new Error("Invalid TTS response from server");
        }
        setAudioUrl(audio_url);

        if (!audioRef.current) return false;
        const audio = audioRef.current;
        const playableUrl =
          audio_base64 && content_type
            ? base64ToObjectUrl(audio_base64, content_type)
            : audio_url;

        if (audioObjectUrlRef.current) {
          URL.revokeObjectURL(audioObjectUrlRef.current);
          audioObjectUrlRef.current = null;
        }

        if (playableUrl.startsWith("blob:")) {
          audioObjectUrlRef.current = playableUrl;
        }

        await loadAudioSource(audio, playableUrl, false);
        if (audioRef.current === audio) {
          audioRef.current.muted = isMutedRef.current;
        }

        return true;
      } catch (e) {
        if (isAbortError(e)) return false;
        const msg = e instanceof Error ? e.message : "Could not generate audio";
        if (opts?.silent) {
          toast.error(msg, { id: "read-tts-prepare" });
        } else {
          toast.error(msg);
        }
        return false;
      } finally {
        ttsLoadInProgressRef.current = false;
        if (!opts?.silent) setAudioLoading(false);
        if (ttsAbortRef.current === ac) ttsAbortRef.current = null;
      }
    })();

    activeTtsPromiseRef.current = { key, promise: innerPromise };
    try {
      return await innerPromise;
    } finally {
      if (activeTtsPromiseRef.current?.promise === innerPromise) {
        activeTtsPromiseRef.current = null;
      }
    }
  }

  useEffect(() => {
    if (loading) return;
    if (isLowBandwidth) return;
    const sec = sections[currentChapter];
    if (!sec?.id || !sec.raw_text?.trim()) return;
    void loadSectionAudio({ silent: true });
    return () => {
      ttsAbortRef.current?.abort();
    };
  }, [loading, currentChapter, playbackSpeed, sections, isLowBandwidth]);

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      // Show context menu for highlighting/notes
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <p className="text-destructive">{error}</p>
          <Link href="/library">
            <Button variant="outline">Back to Library</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className={cn("min-h-screen transition-colors", theme.bg)}>
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center justify-between h-14 px-4">
            {/* Left Section */}
            <div className="flex items-center gap-4">
              <Link href="/library">
                <Button variant="ghost" size="icon" aria-label="Back to library">
                  <ArrowLeft className="h-5 w-5" aria-hidden />
                </Button>
              </Link>
              <div className="hidden md:block">
                <h1 className="font-semibold text-foreground truncate max-w-[300px]">
                  {documentTitle}
                </h1>
                <p className="text-xs text-muted-foreground">
                  Section {currentChapter + 1}: {sectionTitle}
                </p>
              </div>
            </div>

            {/* Center Section - Progress */}
            <div className="flex items-center gap-4 flex-1 max-w-md mx-8">
              <span className="text-sm text-muted-foreground">
                {currentChapter + 1}
              </span>
              <Progress
                value={sections.length ? ((currentChapter + 1) / sections.length) * 100 : 0}
                className="flex-1 h-1.5"
              />
              <span className="text-sm text-muted-foreground">
                {sections.length}
              </span>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowTOC(!showTOC)}
                    aria-label="Table of contents"
                  >
                    <List className="h-5 w-5" aria-hidden />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Table of Contents</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Add bookmark">
                    <BookmarkPlus className="h-5 w-5" aria-hidden />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Add Bookmark</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowAdaptPanel(true)}
                    aria-label="AI adapt"
                  >
                    <Wand2 className="h-5 w-5" aria-hidden />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>AI Adapt</TooltipContent>
              </Tooltip>

              {/* Settings Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Reading settings">
                    <Settings2 className="h-5 w-5" aria-hidden />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80" align="end">
                  {hasAnyDisability && (
                    <div className="p-2 rounded-lg bg-primary/10 mb-3">
                      <p className="text-xs font-medium text-primary">Settings optimized for your needs</p>
                      <p className="text-xs text-muted-foreground">Based on your accessibility profile</p>
                    </div>
                  )}
                  <Tabs defaultValue="display">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="display">Display</TabsTrigger>
                      <TabsTrigger value="reading">Reading</TabsTrigger>
                      <TabsTrigger value="a11y">Accessibility</TabsTrigger>
                    </TabsList>

                    <TabsContent value="display" className="space-y-4 pt-4">
                      {/* Font Size */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Font Size</Label>
                          <span className="text-sm text-muted-foreground">
                            {fontSize}px
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setFontSize(Math.max(12, fontSize - 2))}
                            aria-label="Decrease font size"
                          >
                            <Minus className="h-4 w-4" aria-hidden />
                          </Button>
                          <Slider
                            value={[fontSize]}
                            onValueChange={([v]) => setFontSize(v)}
                            min={12}
                            max={32}
                            step={1}
                            className="flex-1"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setFontSize(Math.min(32, fontSize + 2))}
                            aria-label="Increase font size"
                          >
                            <Plus className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      </div>

                      {/* Font Family */}
                      <div className="space-y-2">
                        <Label className="text-sm">Font Family</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {fontOptions.map((f) => (
                            <button
                              key={f.id}
                              onClick={() => setSelectedFont(f.id)}
                              className={cn(
                                "px-3 py-2 rounded-lg border text-sm transition-colors",
                                f.className,
                                selectedFont === f.id
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Color Theme */}
                      <div className="space-y-2">
                        <Label className="text-sm">Color Theme</Label>
                        <div className="grid grid-cols-4 gap-2">
                          {colorThemes.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSelectedTheme(t.id)}
                              aria-label={`Color theme: ${t.label}`}
                              className={cn(
                                "w-full aspect-square rounded-lg border-2 transition-all",
                                t.bg,
                                selectedTheme === t.id
                                  ? "border-primary ring-2 ring-primary/20"
                                  : "border-border"
                              )}
                            >
                              <span className={cn("text-xs font-medium", t.text)}>
                                Aa
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Text Alignment */}
                      <div className="space-y-2">
                        <Label className="text-sm">Text Alignment</Label>
                        <div className="flex gap-2">
                          {[
                            { id: "left", icon: AlignLeft },
                            { id: "center", icon: AlignCenter },
                            { id: "justify", icon: AlignJustify },
                          ].map(({ id, icon: Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setTextAlign(id as typeof textAlign)}
                              aria-label={`Align text ${id}`}
                              className={cn(
                                "flex-1 p-2 rounded-lg border transition-colors",
                                textAlign === id
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              )}
                            >
                              <Icon className="h-4 w-4 mx-auto" aria-hidden />
                            </button>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="reading" className="space-y-4 pt-4">
                      {/* Line Height */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Line Height</Label>
                          <span className="text-sm text-muted-foreground">
                            {lineHeight.toFixed(1)}
                          </span>
                        </div>
                        <Slider
                          value={[lineHeight]}
                          onValueChange={([v]) => setLineHeight(v)}
                          min={1.2}
                          max={3}
                          step={0.1}
                        />
                      </div>

                      {/* Word Spacing */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Word Spacing</Label>
                          <span className="text-sm text-muted-foreground">
                            {wordSpacing}px
                          </span>
                        </div>
                        <Slider
                          value={[wordSpacing]}
                          onValueChange={([v]) => setWordSpacing(v)}
                          min={0}
                          max={10}
                          step={1}
                        />
                      </div>

                      {/* Letter Spacing */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Letter Spacing</Label>
                          <span className="text-sm text-muted-foreground">
                            {letterSpacing}px
                          </span>
                        </div>
                        <Slider
                          value={[letterSpacing]}
                          onValueChange={([v]) => setLetterSpacing(v)}
                          min={0}
                          max={5}
                          step={0.5}
                        />
                      </div>

                      {/* Focus Mode */}
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Focus Mode</Label>
                        <Switch
                          checked={focusMode}
                          onCheckedChange={setFocusMode}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="a11y" className="space-y-4 pt-4">
                      {/* Reading Ruler */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Reading Ruler</Label>
                          <Switch
                            checked={rulerEnabled}
                            onCheckedChange={setRulerEnabled}
                          />
                        </div>
                        {rulerEnabled && (
                          <Slider
                            value={[rulerPosition]}
                            onValueChange={([v]) => setRulerPosition(v)}
                            min={10}
                            max={90}
                            step={1}
                          />
                        )}
                      </div>

                      {/* Dyslexia Friendly */}
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => {
                          setSelectedFont("dyslexic");
                          setLineHeight(2);
                          setWordSpacing(4);
                          setLetterSpacing(1);
                        }}
                      >
                        <Sparkles className="h-4 w-4 mr-2" />
                        Apply Dyslexia-Friendly Settings
                      </Button>

                      {/* High Contrast */}
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => setSelectedTheme("contrast")}
                      >
                        <Sun className="h-4 w-4 mr-2" />
                        High Contrast Mode
                      </Button>
                    </TabsContent>
                  </Tabs>
                </PopoverContent>
              </Popover>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-5 w-5" aria-hidden />
                    ) : (
                      <Maximize2 className="h-5 w-5" aria-hidden />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex">
          {/* Table of Contents Sidebar */}
          <AnimatePresence>
            {showTOC && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 280, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={tocMotionTransition}
                className="border-r border-border bg-card overflow-hidden"
              >
                <div className="p-4 w-[280px]">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Contents</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setShowTOC(false)}
                      aria-label="Close table of contents"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                  <nav className="space-y-1">
                    {sections.map((section, index) => (
                      <button
                        key={section.id}
                        onClick={() => {
                          setCurrentChapter(index);
                          setShowTOC(false);
                        }}
                        className={cn(
                          "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
                          currentChapter === index
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <span className="font-medium">Section {index + 1}</span>
                        <p className="text-xs mt-0.5 truncate">
                          {section.title || "Untitled Section"}
                        </p>
                      </button>
                    ))}
                  </nav>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Reading Area */}
          <div className="flex-1 relative">
            {/* Reading Ruler */}
            {rulerEnabled && (
              <div
                className="absolute left-0 right-0 h-12 bg-primary/10 pointer-events-none z-10"
                style={{ top: `${rulerPosition}%` }}
              />
            )}

            <div
              ref={contentRef}
              className={cn(
                "max-w-3xl mx-auto px-8 py-12 transition-all",
                theme.bg,
                theme.text,
                font.className,
                focusMode && "max-w-2xl"
              )}
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: lineHeight,
                wordSpacing: `${wordSpacing}px`,
                letterSpacing: `${letterSpacing}px`,
                textAlign: textAlign,
              }}
              onMouseUp={handleTextSelection}
            >
              <motion.div
                key={currentChapter}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={readerMotionTransition}
              >
                <h2 className="text-2xl font-bold mb-8">{sectionTitle}</h2>
                {sectionContent.split("\n\n").map((paragraph, index) => (
                  <p key={index} className="mb-6">
                    {paragraph}
                  </p>
                ))}
              </motion.div>
            </div>

            {/* Page Navigation */}
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4">
              <Button
                variant="outline"
                size="icon"
                className="rounded-full h-12 w-12 shadow-lg"
                onClick={() => setCurrentChapter(Math.max(0, currentChapter - 1))}
                disabled={currentChapter === 0}
                aria-label="Previous section"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="rounded-full h-12 w-12 shadow-lg"
                onClick={() =>
                  setCurrentChapter(
                    Math.min(sections.length - 1, currentChapter + 1)
                  )
                }
                disabled={currentChapter === sections.length - 1}
                aria-label="Next section"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </Button>
            </div>
          </div>
        </div>

        {/* TTS Control Bar */}
        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-card/95 backdrop-blur-lg">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <div className="flex items-center gap-4">
              {/* Waveform Visualization */}
              <div className="w-24 h-8">
                {isPlaying && <Waveform isPlaying={isPlaying} />}
              </div>

              {/* Playback Controls */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    if (audioRef.current) {
                      const time = Math.max(0, audioRef.current.currentTime - 10);
                      audioRef.current.currentTime = time;
                      setAudioCurrentTime(time);
                    }
                  }}
                  aria-label="Skip back 10 seconds"
                >
                  <SkipBack className="h-4 w-4" aria-hidden />
                </Button>
                <Button
                  variant="default"
                  size="icon"
                  className="h-10 w-10 rounded-full"
                  aria-label={isPlaying ? "Pause" : "Play"}
                  onClick={async () => {
                    const audio = audioRef.current;
                    if (!audio) return;

                    if (isPlaying) {
                      audio.pause();
                      setIsPlaying(false);
                      return;
                    }

                    const hasSource = Boolean(audio.currentSrc);

                    if (!hasSource && !audioLoading) {
                      const loaded = await loadSectionAudio();
                      if (!loaded || !audioRef.current) return;
                    } else if (!hasSource && audioLoading) {
                      return;
                    }

                    const el = audioRef.current;
                    if (!el) return;

                    try {
                      el.volume = 1;
                      el.muted = isMuted;
                      await el.play();
                      setIsPlaying(true);
                    } catch (err) {
                      console.error("Play failed:", err);
                      const name = err instanceof Error ? err.name : "";
                      if (name === "NotAllowedError") {
                        toast.error(
                          "Browser blocked audio. Tap play again, or wait for this section to finish loading.",
                        );
                      } else {
                        toast.error("Playback failed");
                      }
                    }
                  }}
                >
                  {audioLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  ) : isPlaying ? (
                    <Pause className="h-5 w-5" aria-hidden />
                  ) : (
                    <Play className="h-5 w-5 ml-0.5" aria-hidden />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    if (audioRef.current) {
                      const time = Math.min(
                        audioDuration || audioRef.current.duration || 0,
                        audioRef.current.currentTime + 10
                      );
                      audioRef.current.currentTime = time;
                      setAudioCurrentTime(time);
                    }
                  }}
                  aria-label="Skip forward 10 seconds"
                >
                  <SkipForward className="h-4 w-4" aria-hidden />
                </Button>
              </div>

              {/* Progress */}
              <div className="flex-1">
                <Slider
                  value={[
                    audioDuration > 0
                      ? (audioCurrentTime / audioDuration) * 100
                      : 0,
                  ]}
                  onValueChange={([value]) => {
                    if (audioRef.current && audioDuration > 0) {
                      const time = (value / 100) * audioDuration;
                      audioRef.current.currentTime = time;
                      setAudioCurrentTime(time);
                    }
                  }}
                  max={100}
                  step={1}
                  className="cursor-pointer"
                />
              </div>

              {/* Time */}
              <span className="text-sm text-muted-foreground min-w-[80px] text-right">
                {formatTime(audioCurrentTime)} / {formatTime(audioDuration)}
              </span>

              {/* Speed Control */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-xs">
                    {playbackSpeed}x
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48" align="end">
                  <div className="space-y-2">
                    <Label className="text-xs">Playback Speed</Label>
                    <div className="grid grid-cols-4 gap-1">
                      {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                        <button
                          key={speed}
                          onClick={() => setPlaybackSpeed(speed)}
                          className={cn(
                            "px-2 py-1 rounded text-xs transition-colors",
                            playbackSpeed === speed
                              ? "bg-primary text-primary-foreground"
                              : "hover:bg-muted"
                          )}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* Volume */}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setIsMuted(!isMuted)}
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden />
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* AI Adapt Panel */}
        <Sheet open={showAdaptPanel} onOpenChange={setShowAdaptPanel}>
          <SheetContent className="w-[400px] sm:w-[540px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-primary" />
                AI Adapt
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6 space-y-6">
              <p className="text-sm text-muted-foreground">
                Transform this document to better match your learning needs.
              </p>

              <div className="space-y-4">
                <Link href={`/adapt/${documentId}`}>
                  <div className="p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10">
                        <Type className="h-5 w-5 text-blue-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Simplify Text
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Make complex content easier to understand
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>

                <Link href={`/translate/${documentId}`}>
                  <div className="p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-green-500/10">
                        <Languages className="h-5 w-5 text-green-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Translate
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Convert to another language
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>

                <Link href={`/study-packs/create?doc=${documentId}`}>
                  <div className="p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-500/10">
                        <Sparkles className="h-5 w-5 text-purple-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Generate Study Pack
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Create flashcards and quizzes
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  );
}
