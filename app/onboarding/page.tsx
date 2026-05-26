"use client";

import { useEffect, useReducer, useTransition } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { completeOnboarding } from "@/app/onboarding/actions";
import { DEFAULT_ACCESSIBILITY_PROFILE, type AccessibilityProfile } from "@/types/database";

const STORAGE_KEY = "includ-ed-onboarding";

type OnboardingState = AccessibilityProfile & { step: number };

type OnboardingAction =
  | { type: "SET_DISABILITY_TYPES"; payload: string[] }
  | { type: "SET_READING_PREFS"; payload: Partial<Pick<AccessibilityProfile, "font_size" | "reading_level" | "dyslexia_font">> }
  | {
      type: "SET_DISPLAY_PREFS";
      payload: Partial<Pick<AccessibilityProfile, "theme" | "high_contrast" | "motion_reduction" | "color_filter">>;
    }
  | { type: "SET_AUDIO_PREFS"; payload: Partial<Pick<AccessibilityProfile, "language" | "tts_speed" | "tts_voice">> }
  | { type: "NEXT_STEP" }
  | { type: "PREV_STEP" };

const MAX_STEP = 3;

function reducer(state: OnboardingState, action: OnboardingAction): OnboardingState {
  switch (action.type) {
    case "SET_DISABILITY_TYPES":
      return { ...state, disability_types: action.payload };
    case "SET_READING_PREFS":
      return { ...state, ...action.payload };
    case "SET_DISPLAY_PREFS":
      return { ...state, ...action.payload };
    case "SET_AUDIO_PREFS":
      return { ...state, ...action.payload };
    case "NEXT_STEP":
      return { ...state, step: Math.min(MAX_STEP, state.step + 1) };
    case "PREV_STEP":
      return { ...state, step: Math.max(0, state.step - 1) };
    default:
      return state;
  }
}

function restoreState(): OnboardingState {
  if (typeof window === "undefined") {
    return { ...DEFAULT_ACCESSIBILITY_PROFILE, step: 0 };
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ACCESSIBILITY_PROFILE, step: 0 };
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    return {
      ...DEFAULT_ACCESSIBILITY_PROFILE,
      ...parsed,
      step: Math.max(0, Math.min(MAX_STEP, Number(parsed.step ?? 0))),
    };
  } catch {
    return { ...DEFAULT_ACCESSIBILITY_PROFILE, step: 0 };
  }
}

export default function OnboardingPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [state, dispatch] = useReducer(reducer, undefined, restoreState);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const toggleDisabilityType = (value: string) => {
    const next = state.disability_types.includes(value)
      ? state.disability_types.filter((item) => item !== value)
      : [...state.disability_types, value];
    dispatch({ type: "SET_DISABILITY_TYPES", payload: next });
  };

  const handleComplete = () => {
    startTransition(async () => {
      const result = await completeOnboarding(state);
      if (!result.success) {
        toast.error(result.error ?? "Could not complete onboarding.");
        return;
      }
      confetti({ particleCount: 140, spread: 70, origin: { y: 0.65 } });
      sessionStorage.removeItem(STORAGE_KEY);
      router.push("/dashboard");
    });
  };

  return (
    <main id="main-content" className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header>
        <p className="text-sm text-muted-foreground">Step {state.step + 1} of 4</p>
        <h1 className="text-3xl font-bold">Personalize your IncludEd experience</h1>
      </header>

      {state.step === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Disability types</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {["visual", "hearing", "dyslexia", "adhd", "motor", "cognitive"].map((item) => (
              <Button
                key={item}
                type="button"
                variant={state.disability_types.includes(item) ? "default" : "outline"}
                onClick={() => toggleDisabilityType(item)}
                className="justify-start capitalize"
              >
                {item}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {state.step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Reading preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label>Font size</Label>
              <Select
                value={state.font_size}
                onValueChange={(value) =>
                  dispatch({
                    type: "SET_READING_PREFS",
                    payload: { font_size: value as AccessibilityProfile["font_size"] },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">Small</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="large">Large</SelectItem>
                  <SelectItem value="x-large">X-Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reading level</Label>
              <div className="flex gap-2">
                {(["basic", "standard", "advanced"] as const).map((level) => (
                  <Button
                    key={level}
                    type="button"
                    variant={state.reading_level === level ? "default" : "outline"}
                    onClick={() => dispatch({ type: "SET_READING_PREFS", payload: { reading_level: level } })}
                  >
                    {level}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="dyslexia-font"
                checked={state.dyslexia_font}
                onCheckedChange={(checked) =>
                  dispatch({ type: "SET_READING_PREFS", payload: { dyslexia_font: checked === true } })
                }
              />
              <Label htmlFor="dyslexia-font">Enable dyslexia-friendly font</Label>
            </div>
          </CardContent>
        </Card>
      )}

      {state.step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Display preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label>Theme</Label>
              <div className="flex gap-2">
                {(["light", "dark", "high-contrast"] as const).map((theme) => (
                  <Button
                    key={theme}
                    type="button"
                    variant={state.theme === theme ? "default" : "outline"}
                    onClick={() => dispatch({ type: "SET_DISPLAY_PREFS", payload: { theme } })}
                  >
                    {theme}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="high-contrast">High contrast</Label>
                <Checkbox
                  id="high-contrast"
                  checked={state.high_contrast}
                  onCheckedChange={(checked) =>
                    dispatch({ type: "SET_DISPLAY_PREFS", payload: { high_contrast: checked === true } })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="motion-reduction">Reduce motion</Label>
                <Checkbox
                  id="motion-reduction"
                  checked={state.motion_reduction}
                  onCheckedChange={(checked) =>
                    dispatch({ type: "SET_DISPLAY_PREFS", payload: { motion_reduction: checked === true } })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Color filter</Label>
              <Select
                value={state.color_filter}
                onValueChange={(value) =>
                  dispatch({
                    type: "SET_DISPLAY_PREFS",
                    payload: { color_filter: value as AccessibilityProfile["color_filter"] },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="protanopia">Protanopia</SelectItem>
                  <SelectItem value="deuteranopia">Deuteranopia</SelectItem>
                  <SelectItem value="tritanopia">Tritanopia</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {state.step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 4: Audio & language</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Input
                id="language"
                value={state.language}
                onChange={(event) => dispatch({ type: "SET_AUDIO_PREFS", payload: { language: event.target.value } })}
              />
            </div>
            <div className="space-y-2">
              <Label>TTS speed: {state.tts_speed.toFixed(1)}x</Label>
              <Slider
                value={[state.tts_speed]}
                min={0.5}
                max={2}
                step={0.1}
                onValueChange={([value]) => dispatch({ type: "SET_AUDIO_PREFS", payload: { tts_speed: value } })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="voice">TTS voice</Label>
              <Input
                id="voice"
                value={state.tts_voice}
                onChange={(event) => dispatch({ type: "SET_AUDIO_PREFS", payload: { tts_voice: event.target.value } })}
              />
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await fetch("/api/tts/preview", { method: "POST" });
                  toast.info("Voice preview coming soon");
                }}
              >
                Preview voice
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-between">
        <Button type="button" variant="outline" disabled={state.step === 0 || isPending} onClick={() => dispatch({ type: "PREV_STEP" })}>
          Back
        </Button>
        {state.step < MAX_STEP ? (
          <Button type="button" onClick={() => dispatch({ type: "NEXT_STEP" })}>
            Continue
          </Button>
        ) : (
          <Button type="button" disabled={isPending} onClick={handleComplete}>
            {isPending ? "Saving..." : "Complete"}
          </Button>
        )}
      </div>
    </main>
  );
}
