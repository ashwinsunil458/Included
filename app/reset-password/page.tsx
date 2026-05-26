"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";
import { updatePassword } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";

const schema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/\d/, "Password must include at least one number."),
});

type Values = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  const onSubmit = (values: Values) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("password", values.password);
      const result = await updatePassword(formData);
      if (!result.success) {
        toast.error(result.error ?? "Could not update password.");
        return;
      }
      toast.success("Password updated successfully.");
      router.push("/login");
    });
  };

  return (
    <main id="main-content" className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6">
      <div className="mb-8">
        <Logo size="md" />
        <h1 className="mt-8 text-3xl font-bold">Reset password</h1>
        <p className="mt-2 text-muted-foreground">Set your new password below.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
          <p className="text-sm text-destructive min-h-5" aria-live="polite">
            {errors.password?.message}
          </p>
        </div>
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          Update password
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Back to{" "}
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          sign in
        </Link>
      </p>
    </main>
  );
}
