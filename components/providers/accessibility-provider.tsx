"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_ACCESSIBILITY_PROFILE,
  DISABILITY_TYPES,
  type AccessibilityProfile,
  type DisabilityDefaults,
} from "@/types/database";

const STORAGE_KEY = "includ-ed-accessibility";

export function getDisabilityDefaults(disabilityTypes: string[]): DisabilityDefaults {
  const defaults: DisabilityDefaults = {};

  if (disabilityTypes.includes(DISABILITY_TYPES.VISUAL)) {
    defaults.font_size = "large";
    defaults.high_contrast = true;
    defaults.tts_speed = 0.8;
    defaults.tts_auto_play = false;
    defaults.reading_level = "standard";
  }

  if (disabilityTypes.includes(DISABILITY_TYPES.HEARING)) {
    defaults.show_captions = true;
    defaults.tts_auto_play = false;
    defaults.reading_level = "standard";
  }

  if (disabilityTypes.includes(DISABILITY_TYPES.COGNITIVE)) {
    defaults.font_size = "large";
    defaults.dyslexia_font = true;
    defaults.reading_level = "basic";
    defaults.motion_reduction = true;
    defaults.simplified_layout = true;
  }

  if (disabilityTypes.includes(DISABILITY_TYPES.LOW_BANDWIDTH)) {
    defaults.motion_reduction = true;
    defaults.reading_level = "basic";
    defaults.offline_first = true;
  }

  return defaults;
}

export interface AccessibilityContextValue {
  profile: AccessibilityProfile;
  updateProfile: (partial: Partial<AccessibilityProfile>) => void;
  isLoading: boolean;
  isSyncing: boolean;
  fontSize: number;
  reducedMotion: boolean;
  disabilityTypes: string[];
  disabilityDefaults: DisabilityDefaults;
  hasDisability: (type: string) => boolean;
  isVisuallyImpaired: boolean;
  isHearingImpaired: boolean;
  isCognitive: boolean;
  isLowBandwidth: boolean;
}

export const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

const FONT_SIZE_SCALE: Record<AccessibilityProfile["font_size"], number> = {
  small: 0.875,
  medium: 1,
  large: 1.125,
  "x-large": 1.25,
};

function parseStoredProfile(input: string | null): AccessibilityProfile | null {
  if (!input) return null;
  try {
    const parsed = JSON.parse(input) as Partial<AccessibilityProfile>;
    return { ...DEFAULT_ACCESSIBILITY_PROFILE, ...parsed };
  } catch {
    return null;
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<AccessibilityProfile>(DEFAULT_ACCESSIBILITY_PROFILE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydratedRef = useRef(false);

  const applyProfileToDom = useCallback((nextProfile: AccessibilityProfile) => {
    const html = document.documentElement;
    html.setAttribute("data-theme", nextProfile.theme);
    html.setAttribute("data-font", nextProfile.dyslexia_font ? "dyslexia" : "default");
    html.setAttribute("data-color-filter", nextProfile.color_filter);
    html.setAttribute("data-reduce-motion", String(nextProfile.motion_reduction));
    html.style.setProperty("--font-size-scale", String(FONT_SIZE_SCALE[nextProfile.font_size]));
  }, []);

  useEffect(() => {
    applyProfileToDom(profile);
  }, [applyProfileToDom, profile]);

  const disabilityTypes = useMemo(() => profile.disability_types ?? [], [profile.disability_types]);
  const disabilityDefaults = useMemo(() => getDisabilityDefaults(disabilityTypes), [disabilityTypes]);

  const isVisuallyImpaired = disabilityTypes.includes(DISABILITY_TYPES.VISUAL);
  const isHearingImpaired = disabilityTypes.includes(DISABILITY_TYPES.HEARING);
  const isCognitive = disabilityTypes.includes(DISABILITY_TYPES.COGNITIVE);
  const isLowBandwidth = disabilityTypes.includes(DISABILITY_TYPES.LOW_BANDWIDTH);

  const hasDisability = useCallback((type: string) => disabilityTypes.includes(type), [disabilityTypes]);

  useEffect(() => {
    const body = document.body;
    const clearBodyDisabilityAttrs = () => {
      body.removeAttribute("data-disabilities");
      body.removeAttribute("data-high-contrast");
      body.removeAttribute("data-font-size");
      body.removeAttribute("data-dyslexia");
      body.removeAttribute("data-reduced-motion");
    };

    if (disabilityTypes.length === 0) {
      clearBodyDisabilityAttrs();
      return;
    }

    body.setAttribute("data-disabilities", disabilityTypes.join(" "));

    if (isVisuallyImpaired) {
      body.setAttribute("data-high-contrast", "true");
      body.setAttribute("data-font-size", "large");
    }

    if (isCognitive) {
      body.setAttribute("data-dyslexia", "true");
      body.setAttribute("data-reduced-motion", "true");
      body.setAttribute("data-font-size", "large");
    }

    if (isLowBandwidth) {
      body.setAttribute("data-reduced-motion", "true");
    }

    return () => {
      clearBodyDisabilityAttrs();
    };
  }, [disabilityTypes, isVisuallyImpaired, isCognitive, isLowBandwidth]);

  useEffect(() => {
    const hydrate = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        const local = parseStoredProfile(localStorage.getItem(STORAGE_KEY));
        if (local) setProfile(local);
        setIsLoading(false);
        hydratedRef.current = true;
        return;
      }

      setUserId(user.id);
      const local = parseStoredProfile(localStorage.getItem(STORAGE_KEY));
      const { data: existing } = await supabase
        .from("profiles")
        .select("accessibility_profile")
        .eq("id", user.id)
        .maybeSingle();

      const remoteProfile = (existing?.accessibility_profile ?? null) as Partial<AccessibilityProfile> | null;
      const merged = { ...DEFAULT_ACCESSIBILITY_PROFILE, ...(remoteProfile ?? {}) };
      setProfile(merged);

      if (local) {
        await supabase
          .from("profiles")
          .update({ accessibility_profile: { ...merged, ...local } })
          .eq("id", user.id);
        setProfile({ ...merged, ...local });
        localStorage.removeItem(STORAGE_KEY);
      }

      setIsLoading(false);
      hydratedRef.current = true;
    };

    void hydrate();
  }, []);

  const syncProfile = useCallback(
    async (nextProfile: AccessibilityProfile) => {
      if (!hydratedRef.current) return;
      if (!userId) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
        return;
      }
      setIsSyncing(true);
      try {
        const supabase = createClient();
        await supabase.from("profiles").update({ accessibility_profile: nextProfile }).eq("id", userId);
      } finally {
        setIsSyncing(false);
      }
    },
    [userId],
  );

  const updateProfile = useCallback(
    (partial: Partial<AccessibilityProfile>) => {
      setProfile((prev) => {
        const nextProfile = { ...prev, ...partial };
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          void syncProfile(nextProfile);
        }, 500);
        return nextProfile;
      });
    },
    [syncProfile],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      profile,
      updateProfile,
      isLoading,
      isSyncing,
      fontSize: 16 * FONT_SIZE_SCALE[profile.font_size],
      reducedMotion: profile.motion_reduction,
      disabilityTypes,
      disabilityDefaults,
      hasDisability,
      isVisuallyImpaired,
      isHearingImpaired,
      isCognitive,
      isLowBandwidth,
    }),
    [
      disabilityDefaults,
      disabilityTypes,
      hasDisability,
      isCognitive,
      isHearingImpaired,
      isLowBandwidth,
      isLoading,
      isSyncing,
      isVisuallyImpaired,
      profile,
      updateProfile,
    ],
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}
