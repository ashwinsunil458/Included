"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_ACCESSIBILITY_PROFILE } from "@/types/database";

type ActionResult<T = unknown> = {
  success: boolean;
  error?: string;
  data?: T;
};

const onboardingSchema = z.object({
  disability_types: z.array(z.string()),
  font_size: z.enum(["small", "medium", "large", "x-large"]),
  reading_level: z.enum(["basic", "standard", "advanced"]),
  dyslexia_font: z.boolean(),
  high_contrast: z.boolean(),
  motion_reduction: z.boolean(),
  color_filter: z.enum(["none", "protanopia", "deuteranopia", "tritanopia"]),
  theme: z.enum(["light", "dark", "high-contrast"]),
  language: z.string().min(2),
  tts_speed: z.number().min(0.5).max(2),
  tts_voice: z.string().min(1),
});

export async function completeOnboarding(
  profile: Partial<typeof DEFAULT_ACCESSIBILITY_PROFILE>,
): Promise<ActionResult> {
  const parsed = onboardingSchema.safeParse({ ...DEFAULT_ACCESSIBILITY_PROFILE, ...profile });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid onboarding data." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Please sign in again to continue onboarding." };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      accessibility_profile: parsed.data,
      onboarding_completed: true,
    })
    .eq("id", user.id);

  if (profileError) {
    return { success: false, error: "Could not save your onboarding profile." };
  }

  const { error: userError } = await supabase.auth.updateUser({
    data: { onboarding_completed: true },
  });
  if (userError) {
    return { success: false, error: "Profile saved, but user metadata sync failed. Try again." };
  }

  return { success: true };
}
