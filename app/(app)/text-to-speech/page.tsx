"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  Volume2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Loader2,
  Check,
  Download,
  Settings2,
  Mic,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Waveform } from "@/components/decorative/waveform";

/** UI-only presets when ElevenLabs voice list is unavailable (IDs are not sent to the API). */
const STUDIO_VOICES = [
  {
    id: "sarah",
    name: "Sarah",
    description: "Natural, warm female voice",
    preview: "Hi, I'm Sarah. I have a natural, warm voice.",
  },
  {
    id: "james",
    name: "James",
    description: "Clear, professional male voice",
    preview: "Hello, I'm James. My voice is clear and professional.",
  },
  {
    id: "emma",
    name: "Emma",
    description: "Friendly, energetic female voice",
    preview: "Hey there, I'm Emma! I bring energy to your content.",
  },
  {
    id: "david",
    name: "David",
    description: "Deep, authoritative male voice",
    preview: "Greetings, I'm David. I have a deep, authoritative tone.",
  },
  {
    id: "aria",
    name: "Aria",
    description: "Calm, soothing female voice",
    preview: "Hello, I'm Aria. My voice is calm and soothing.",
  },
] as const;

type CatalogVoice = { id: string; name: string };

const sampleText = `Machine learning is a subset of artificial intelligence that provides systems the ability to automatically learn and improve from experience without being explicitly programmed. Machine learning focuses on the development of computer programs that can access data and use it to learn for themselves.

The process of learning begins with observations or data, such as examples, direct experience, or instruction, in order to look for patterns in data and make better decisions in the future based on the examples that we provide.`;

function base64ToObjectUrl(base64: string, mime: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TextToSpeechPage() {
  const [catalogVoices, setCatalogVoices] = useState<CatalogVoice[] | null>(null);
  const [voicesLoading, setVoicesLoading] = useState(true);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(STUDIO_VOICES[0].id);
  const [speed, setSpeed] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [text, setText] = useState(sampleText);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [generatedBytes, setGeneratedBytes] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewObjectUrlRef = useRef<string | null>(null);

  const usingRealVoices = Boolean(catalogVoices?.length);

  const studioVoice = STUDIO_VOICES.find((v) => v.id === selectedVoiceId);
  const catalogVoice = catalogVoices?.find((v) => v.id === selectedVoiceId);
  const displayName = catalogVoice?.name ?? studioVoice?.name ?? "Voice";

  const voiceIdForApi = usingRealVoices ? selectedVoiceId : undefined;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setVoicesLoading(true);
      try {
        const r = await fetch("/api/tts/voices");
        if (!r.ok || cancelled) return;
        const data = (await r.json()) as { voices?: CatalogVoice[] };
        if (cancelled || !data.voices?.length) return;
        const topFive = data.voices.slice(0, 5);
        setCatalogVoices(topFive);
        setSelectedVoiceId(topFive[0].id);
      } catch {
        /* keep studio list */
      } finally {
        if (!cancelled) setVoicesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    const onTime = () => setCurrentTimeSec(audio.currentTime);
    const onMeta = () => setDurationSec(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTimeSec(0);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnded);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, isComplete]);

  const revokePreview = useCallback(() => {
    const a = previewAudioRef.current;
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
  }, []);

  const handleGenerate = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setIsGenerating(true);
    setIsComplete(false);
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setDurationSec(0);
    setGeneratedBytes(null);

    try {
      const res = await fetch("/api/tts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          speed,
          voice_id: voiceIdForApi,
        }),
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
        throw new Error(`Request failed (${res.status})`);
      }

      if (!res.ok) {
        const msg =
          typeof payload.error === "string" && payload.error.trim()
            ? payload.error.trim()
            : `Could not generate audio (${res.status})`;
        throw new Error(msg);
      }

      const { audio_base64, content_type } = payload;
      if (!audio_base64 || !content_type) {
        throw new Error("Invalid response from server");
      }

      const audio = audioRef.current;
      if (!audio) throw new Error("Audio not ready");

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      const url = base64ToObjectUrl(audio_base64, content_type);
      objectUrlRef.current = url;
      audio.src = url;
      audio.playbackRate = speed;
      audio.load();

      const approxBytes = Math.floor((audio_base64.length * 3) / 4);
      setGeneratedBytes(approxBytes);

      setIsComplete(true);
      toast.success("Audio ready — press play to listen");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not generate audio";
      toast.error(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio?.src) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      toast.error("Playback failed — try clicking play again");
    }
  };

  const handlePreviewVoice = async (voiceListId: string, previewText: string) => {
    revokePreview();
    setPreviewingVoiceId(voiceListId);
    try {
      const vid = usingRealVoices ? voiceListId : undefined;
      const res = await fetch("/api/tts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: previewText.slice(0, 500),
          speed: 1,
          voice_id: vid,
        }),
      });
      const resText = await res.text();
      const payload = JSON.parse(resText) as {
        audio_base64?: string;
        content_type?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(
          typeof payload.error === "string" ? payload.error : "Preview failed",
        );
      }
      if (!payload.audio_base64 || !payload.content_type) throw new Error("Preview failed");

      const url = base64ToObjectUrl(payload.audio_base64, payload.content_type);
      previewObjectUrlRef.current = url;
      const preview = new Audio(url);
      previewAudioRef.current = preview;
      preview.onended = () => {
        revokePreview();
        setPreviewingVoiceId(null);
      };
      await preview.play();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Preview failed";
      toast.error(msg);
      setPreviewingVoiceId(null);
    }
  };

  const handleDownload = () => {
    const url = objectUrlRef.current;
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `speech-${displayName.replace(/\s+/g, "-").toLowerCase()}.mp3`;
    a.click();
  };

  const sliderMax = durationSec > 0 ? durationSec : 1;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="font-semibold text-foreground">Text to Speech</h1>
              <p className="text-sm text-muted-foreground">
                Convert text to natural-sounding audio
              </p>
            </div>
          </div>
          {isComplete && objectUrlRef.current && (
            <Button type="button" className="gap-2" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download Audio
            </Button>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {!usingRealVoices && !voicesLoading && (
          <p className="text-sm text-muted-foreground mb-4 rounded-lg border border-border bg-muted/40 px-4 py-3">
            ElevenLabs account voices could not be loaded (check API key and login). Generation
            uses your server default voice from{" "}
            <code className="text-xs">ELEVENLABS_DEFAULT_VOICE_ID</code>. The names below are UI
            presets only — they do not switch the backend voice until account voices load.
          </p>
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Wand2 className="h-5 w-5 text-primary" />
                  Text to Convert
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Enter or paste text to convert to speech..."
                  className="min-h-[200px] resize-none"
                />
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">{text.length} characters</span>
                  <Button
                    onClick={() => void handleGenerate()}
                    disabled={isGenerating || !text.trim()}
                    className="gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" />
                        Generate Audio
                      </>
                    )}
                  </Button>
                </div>

                {isGenerating && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs text-muted-foreground text-center">
                      Synthesizing with {usingRealVoices ? displayName : "your default ElevenLabs voice"}
                      …
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {isComplete && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-6">
                      <div className="h-24 bg-muted rounded-xl flex items-center justify-center overflow-hidden">
                        <Waveform isPlaying={isPlaying} className="w-full h-16" />
                      </div>

                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => {
                            const a = audioRef.current;
                            if (!a) return;
                            const t = Math.max(0, a.currentTime - 10);
                            a.currentTime = t;
                            setCurrentTimeSec(t);
                          }}
                        >
                          <SkipBack className="h-5 w-5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          className="h-12 w-12 rounded-full"
                          onClick={() => void togglePlay()}
                        >
                          {isPlaying ? (
                            <Pause className="h-5 w-5" />
                          ) : (
                            <Play className="h-5 w-5 ml-0.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => {
                            const a = audioRef.current;
                            if (!a) return;
                            const t = Math.min(durationSec || a.duration || 0, a.currentTime + 10);
                            a.currentTime = t;
                            setCurrentTimeSec(t);
                          }}
                        >
                          <SkipForward className="h-5 w-5" />
                        </Button>

                        <div className="flex-1">
                          <Slider
                            value={[currentTimeSec]}
                            max={sliderMax}
                            step={0.1}
                            onValueChange={([v]) => {
                              const a = audioRef.current;
                              if (!a) return;
                              a.currentTime = v;
                              setCurrentTimeSec(v);
                            }}
                          />
                        </div>

                        <span className="text-sm text-muted-foreground min-w-[100px] text-right tabular-nums">
                          {formatTime(currentTimeSec)} / {formatTime(durationSec)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <div className="flex items-center gap-4">
                          <Badge variant="outline">
                            <Mic className="h-3 w-3 mr-1" />
                            {displayName}
                          </Badge>
                          <span>MP3 / 128kbps</span>
                        </div>
                        <span>Generated just now</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {isComplete && generatedBytes != null && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3"
              >
                <div className="p-2 rounded-full bg-green-500/20">
                  <Check className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Audio Generated Successfully</p>
                  <p className="text-sm text-muted-foreground">
                    {formatTime(durationSec)} duration
                    {generatedBytes > 0
                      ? `, ~${(generatedBytes / (1024 * 1024)).toFixed(1)} MB`
                      : ""}
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Mic className="h-5 w-5 text-primary" />
                  Voice
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {voicesLoading && (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading voices…
                  </p>
                )}
                {(usingRealVoices ? catalogVoices! : STUDIO_VOICES).map((v) => {
                  const id = "id" in v && typeof v.id === "string" ? v.id : (v as { id: string }).id;
                  const name = v.name;
                  const description =
                    "description" in v && typeof (v as { description?: string }).description === "string"
                      ? (v as { description: string }).description
                      : undefined;
                  const preview =
                    "preview" in v && typeof (v as { preview?: string }).preview === "string"
                      ? (v as { preview: string }).preview
                      : `Hello, this is ${name}.`;

                  return (
                    <div
                      key={id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedVoiceId(id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedVoiceId(id);
                        }
                      }}
                      className={cn(
                        "w-full p-3 rounded-xl border-2 text-left transition-all cursor-pointer",
                        selectedVoiceId === id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{name}</span>
                          </div>
                          {description && (
                            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handlePreviewVoice(id, preview);
                          }}
                        >
                          {previewingVoiceId === id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings2 className="h-5 w-5 text-primary" />
                  Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Speed</Label>
                    <span className="text-sm text-muted-foreground">{speed.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[speed]}
                    onValueChange={([v]) => setSpeed(v)}
                    min={0.5}
                    max={2}
                    step={0.1}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Slower</span>
                    <span>Faster</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Pitch</Label>
                    <span className="text-sm text-muted-foreground">{pitch.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[pitch]}
                    onValueChange={([v]) => setPitch(v)}
                    min={0.5}
                    max={1.5}
                    step={0.1}
                  />
                  <p className="text-xs text-muted-foreground">
                    Pitch is UI-only for now; playback speed uses the slider above.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Output Format</Label>
                  <Select defaultValue="mp3">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mp3">MP3 (Recommended)</SelectItem>
                      <SelectItem value="wav">WAV (Lossless)</SelectItem>
                      <SelectItem value="ogg">OGG</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Quality</Label>
                  <Select defaultValue="high">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low (64kbps)</SelectItem>
                      <SelectItem value="medium">Medium (128kbps)</SelectItem>
                      <SelectItem value="high">High (256kbps)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
