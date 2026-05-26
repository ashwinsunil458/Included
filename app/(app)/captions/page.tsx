"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Upload,
  Video,
  Captions,
  Play,
  Pause,
  Loader2,
  Check,
  Download,
  Copy,
  Settings2,
  Type,
  Palette,
  Move,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SUPPORTED_LANGUAGES } from "@/lib/ai/translate";
import { cn } from "@/lib/utils";

type CaptionSegment = {
  start: number;
  end: number;
  text: string;
};

const fontStyles = [
  { id: "sans", label: "Sans-serif", className: "font-sans" },
  { id: "serif", label: "Serif", className: "font-serif" },
  { id: "mono", label: "Monospace", className: "font-mono" },
];

const captionColors = [
  { id: "white", label: "White on Black", text: "text-white", bg: "bg-black/80" },
  { id: "yellow", label: "Yellow on Black", text: "text-yellow-300", bg: "bg-black/80" },
  { id: "black", label: "Black on White", text: "text-black", bg: "bg-white/90" },
  { id: "cyan", label: "Cyan on Black", text: "text-cyan-300", bg: "bg-black/80" },
];

export default function CaptionsPage() {
  const [hasVideo, setHasVideo] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [fontSize, setFontSize] = useState(18);
  const [fontStyle, setFontStyle] = useState("sans");
  const [colorScheme, setColorScheme] = useState("white");
  const [position, setPosition] = useState("bottom");
  const [showSpeakerLabels, setShowSpeakerLabels] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [segments, setSegments] = useState<CaptionSegment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = () => {
    fileInputRef.current?.click();
  };

  async function handleTranscribe() {
    if (!file) return;

    setTranscribing(true);
    setError(null);
    setProgress(0);
    setIsComplete(false);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (language) {
        formData.append("language", language);
      }

      setProgress(35);

      const res = await fetch("/api/captions", {
        method: "POST",
        body: formData,
      });

      setProgress(80);

      if (!res.ok) throw new Error("Transcription failed");

      const data = (await res.json()) as {
        text: string;
        segments?: CaptionSegment[];
      };

      setTranscript(data.text);
      setSegments(data.segments || []);
      setProgress(100);
      setIsComplete(true);
      toast.success("Transcription complete");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transcription failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setTranscribing(false);
    }
  }

  const handleFileChange = (selectedFile: File | null) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setHasVideo(true);
    setIsComplete(false);
    setTranscript(null);
    setSegments([]);
    setCurrentTime(0);
    setProgress(0);
    setError(null);
  };

  const getCurrentCaption = () => {
    return segments.find(
      (c) => currentTime >= c.start && currentTime < c.end
    );
  };

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  }

  const mediaDuration = segments.length > 0 ? segments[segments.length - 1].end : 0;

  const handleCopyTranscript = async () => {
    if (!transcript) return;
    await navigator.clipboard.writeText(transcript);
    toast.success("Transcript copied");
  };

  const handleDownloadTranscript = () => {
    if (!transcript) return;
    const blob = new Blob([transcript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${file?.name || "transcript"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const colorStyle = captionColors.find((c) => c.id === colorScheme) || captionColors[0];
  const font = fontStyles.find((f) => f.id === fontStyle) || fontStyles[0];

  useEffect(() => {
    if (isPlaying && isComplete) {
      const interval = setInterval(() => {
        setCurrentTime((prev) => (prev >= mediaDuration ? 0 : prev + 0.1));
      }, 100);
      return () => clearInterval(interval);
    }
  }, [isPlaying, isComplete, mediaDuration]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="font-semibold text-foreground">
                AI Caption Generator
              </h1>
              <p className="text-sm text-muted-foreground">
                Generate accessible captions for your videos
              </p>
            </div>
          </div>
          {isComplete && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="gap-2"
                onClick={handleCopyTranscript}
              >
                <Copy className="h-4 w-4" />
                Copy Transcript
              </Button>
              <Button
                variant="outline"
                className="gap-2"
                onClick={handleDownloadTranscript}
              >
                <Download className="h-4 w-4" />
                Download TXT
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.mp4,.wav,.m4a,.webm,audio/*,video/mp4,video/webm"
          className="hidden"
          onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
        />
        {!hasVideo ? (
          /* Upload Area */
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-12">
              <div
                onClick={handleUpload}
                className="border-2 border-dashed border-border rounded-2xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="p-6 rounded-full bg-primary/10">
                    <Video className="h-12 w-12 text-primary" />
                  </div>
                  <div>
                    <p className="text-xl font-semibold text-foreground">
                      Upload a video
                    </p>
                    <p className="text-muted-foreground mt-2">
                      Drag and drop or click to browse
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Supports MP3, MP4, WAV, M4A, WebM (max 25MB)
                    </p>
                  </div>
                  <Button className="mt-4 gap-2">
                    <Upload className="h-4 w-4" />
                    Choose Video
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-3 gap-6">
            {/* Video Preview */}
            <div className="col-span-2 space-y-4">
              <Card>
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-slate-900 rounded-t-xl overflow-hidden">
                    {/* Video placeholder */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center text-slate-400">
                        <Video className="h-16 w-16 mx-auto mb-2 opacity-50" />
                        <p>{file?.name || "Upload audio or video"}</p>
                      </div>
                    </div>

                    {/* Caption overlay */}
                    {isComplete && getCurrentCaption() && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                          "absolute left-0 right-0 flex justify-center px-4",
                          position === "bottom" ? "bottom-8" : "top-8"
                        )}
                      >
                        <div
                          className={cn(
                            "px-4 py-2 rounded-lg max-w-[80%]",
                            colorStyle.bg,
                            colorStyle.text,
                            font.className
                          )}
                          style={{ fontSize: `${fontSize}px` }}
                        >
                          {showSpeakerLabels && (
                            <span className="text-primary font-semibold mr-2">
                              [Speaker 1]
                            </span>
                          )}
                          {getCurrentCaption()?.text}
                        </div>
                      </motion.div>
                    )}

                    {/* Play button overlay */}
                    {isComplete && (
                      <button
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity"
                      >
                        <div className="p-4 rounded-full bg-white/20 backdrop-blur">
                          {isPlaying ? (
                            <Pause className="h-8 w-8 text-white" />
                          ) : (
                            <Play className="h-8 w-8 text-white ml-1" />
                          )}
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Video controls */}
                  <div className="p-4 border-t border-border">
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsPlaying(!isPlaying)}
                        disabled={!isComplete}
                      >
                        {isPlaying ? (
                          <Pause className="h-5 w-5" />
                        ) : (
                          <Play className="h-5 w-5" />
                        )}
                      </Button>
                      <Slider
                        value={[currentTime]}
                        max={mediaDuration || 0}
                        step={0.1}
                        onValueChange={([v]) => setCurrentTime(v)}
                        className="flex-1"
                        disabled={!isComplete}
                      />
                      <span className="text-sm text-muted-foreground min-w-[60px]">
                        {formatTime(currentTime)} / {formatTime(mediaDuration)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Generate Button */}
              {!isComplete && (
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Ready to generate captions
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          AI will transcribe and caption your video automatically
                        </p>
                        <div className="mt-3 max-w-xs">
                          <Label className="text-xs text-muted-foreground">
                            Language
                          </Label>
                          <Select value={language} onValueChange={setLanguage}>
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Auto-detect" />
                            </SelectTrigger>
                            <SelectContent>
                              {SUPPORTED_LANGUAGES.map((lang) => (
                                <SelectItem key={lang.code} value={lang.code}>
                                  {lang.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {error && (
                          <p className="text-sm text-destructive mt-3">{error}</p>
                        )}
                      </div>
                      <Button
                        className="gap-2"
                        onClick={handleTranscribe}
                        disabled={transcribing || !file}
                      >
                        {transcribing ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Captions className="h-4 w-4" />
                            Generate Captions
                          </>
                        )}
                      </Button>
                    </div>

                    {transcribing && (
                      <div className="mt-4 space-y-2">
                        <Progress value={progress} className="h-2" />
                        <p className="text-xs text-muted-foreground text-center">
                          Processing audio and generating captions...
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Caption Timeline */}
              {isComplete && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Captions className="h-5 w-5 text-primary" />
                      Caption Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 max-h-[300px] overflow-y-auto">
                    {segments.map((caption, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => setCurrentTime(caption.start)}
                        className={cn(
                          "p-3 rounded-lg cursor-pointer transition-colors",
                          currentTime >= caption.start && currentTime < caption.end
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-muted"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <Badge variant="outline" className="shrink-0">
                            [{formatTime(caption.start)}]
                          </Badge>
                          <p className="text-foreground">{caption.text}</p>
                        </div>
                      </motion.div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {isComplete && transcript && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Captions className="h-5 w-5 text-primary" />
                      Transcript
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={handleCopyTranscript}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={handleDownloadTranscript}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      readOnly
                      value={transcript}
                      className="min-h-[180px]"
                    />
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Settings Panel */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Settings2 className="h-5 w-5 text-primary" />
                    Caption Style
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="text">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="text">
                        <Type className="h-4 w-4" />
                      </TabsTrigger>
                      <TabsTrigger value="color">
                        <Palette className="h-4 w-4" />
                      </TabsTrigger>
                      <TabsTrigger value="position">
                        <Move className="h-4 w-4" />
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="text" className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">Font Size</Label>
                          <span className="text-sm text-muted-foreground">
                            {fontSize}px
                          </span>
                        </div>
                        <Slider
                          value={[fontSize]}
                          onValueChange={([v]) => setFontSize(v)}
                          min={12}
                          max={32}
                          step={1}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Font Style</Label>
                        <Select value={fontStyle} onValueChange={setFontStyle}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fontStyles.map((f) => (
                              <SelectItem key={f.id} value={f.id}>
                                <span className={f.className}>{f.label}</span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </TabsContent>

                    <TabsContent value="color" className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label className="text-sm">Color Scheme</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {captionColors.map((color) => (
                            <button
                              key={color.id}
                              onClick={() => setColorScheme(color.id)}
                              className={cn(
                                "p-3 rounded-lg border-2 transition-all text-sm",
                                color.bg,
                                color.text,
                                colorScheme === color.id
                                  ? "border-primary ring-2 ring-primary/20"
                                  : "border-transparent"
                              )}
                            >
                              Aa
                            </button>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="position" className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label className="text-sm">Position</Label>
                        <Select value={position} onValueChange={setPosition}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bottom">Bottom</SelectItem>
                            <SelectItem value="top">Top</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Speaker Labels</Label>
                        <Switch
                          checked={showSpeakerLabels}
                          onCheckedChange={setShowSpeakerLabels}
                        />
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              {isComplete && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-green-500/10 border border-green-500/20"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-green-500/20">
                      <Check className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        Captions Generated
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {segments.length} captions, {formatTime(mediaDuration)}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
