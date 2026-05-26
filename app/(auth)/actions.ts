"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T = unknown> = {
  success: boolean;
  error?: string;
  data?: T;
};

const emailSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/\d/, "Password must include at least one number."),
});

const signInSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  next: z.string().optional(),
});

const passwordOnlySchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/\d/, "Password must include at least one number."),
});

export async function signUpWithEmail(
  formData: FormData,
): Promise<ActionResult<{ needsEmailConfirmation: boolean }>> {
  const parsed = emailSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid form values." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: fullName || undefined,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error) {
    return {
      success: false,
      error: error.message || "Could not create your account. Please try again.",
    };
  }

  revalidatePath("/", "layout");
  const needsEmailConfirmation = Boolean(data.user && !data.session);
  return {
    success: true,
    data: { needsEmailConfirmation },
  };
}

export async function signInWithEmail(formData: FormData): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next"),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid form values." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const code = "code" in error ? String((error as { code?: string }).code) : "";
    const msg = error.message.toLowerCase();
    if (
      code === "email_not_confirmed" ||
      msg.includes("email not confirmed") ||
      msg.includes("confirm your email")
    ) {
      return {
        success: false,
        error:
          "Confirm your email before signing in. Check your inbox for the confirmation link.",
      };
    }
    return { success: false, error: "Invalid email or password." };
  }

  revalidatePath("/", "layout");
  return { success: true, data: { redirectTo: parsed.data.next || "/dashboard" } };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function resetPassword(formData: FormData): Promise<ActionResult> {
  const email = z.string().email("Enter a valid email address.").safeParse(formData.get("email"));
  if (!email.success) {
    return { success: false, error: email.error.issues[0]?.message ?? "Invalid email." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/reset-password`,
  });

  if (error) {
    return { success: false, error: "Could not send reset email right now." };
  }

  return { success: true };
}

export async function updatePassword(formData: FormData): Promise<ActionResult> {
  const parsed = passwordOnlySchema.safeParse({
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid password." };
  }

  const supabase = await createClient();
  const { data: authState } = await supabase.auth.getUser();

  if (!authState.user) {
    return { success: false, error: "Your reset session has expired. Please request a new link." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { success: false, error: "Could not update password right now." };
  }

  revalidatePath("/", "layout");
  return { success: true };
}
