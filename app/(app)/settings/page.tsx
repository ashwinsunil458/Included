"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useTheme } from "@teispace/next-themes";
import { toast } from "sonner";
import { z } from "zod";
import { useAccessibility } from "@/lib/hooks/use-accessibility";
import { createClient } from "@/lib/supabase/client";
import { signOut } from "@/app/(auth)/actions";
import { DEFAULT_ACCESSIBILITY_PROFILE, type AccessibilityProfile } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const voiceOptions = ["Calm Narrator", "Warm Guide", "Clear Tutor", "Energetic Coach"];

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Za-z]/, "Password must include at least one letter.")
  .regex(/\d/, "Password must include at least one number.");

export default function SettingsPage() {
  const { setTheme } = useTheme();
  const { profile, updateProfile, isSyncing } = useAccessibility();
  const [userEmail, setUserEmail] = useState<string>("");
  const [userId, setUserId] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const fullNameTimerRef = useRef<number | null>(null);
  const [isUpdatingPassword, startPasswordTransition] = useTransition();
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    const loadUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserEmail(user?.email ?? "");
      setUserId(user?.id ?? "");
      setFullName((user?.user_metadata?.full_name as string | undefined) ?? "");
    };
    void loadUser();
  }, []);

  useEffect(() => {
    setTheme(profile.theme);
  }, [profile.theme, setTheme]);

  useEffect(() => {
    if (!isSyncing) {
      const timer = setTimeout(() => toast.success("Saved"), 150);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isSyncing]);

  const previewStyle = useMemo(() => {
    const scaleMap: Record<AccessibilityProfile["font_size"], number> = {
      small: 0.875,
      medium: 1,
      large: 1.125,
      "x-large": 1.25,
    };
    return { fontSize: `${16 * scaleMap[profile.font_size]}px` };
  }, [profile.font_size]);

  const updateNameDebounced = (value: string) => {
    setFullName(value);
    if (fullNameTimerRef.current) {
      clearTimeout(fullNameTimerRef.current);
    }
    fullNameTimerRef.current = window.setTimeout(async () => {
      const supabase = createClient();
      await supabase.from("profiles").update({ full_name: value }).eq("id", userId);
    }, 500);
  };

  const exportProfile = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "includ-ed-profile.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handlePasswordChange = () => {
    startPasswordTransition(async () => {
      const parsed = passwordSchema.safeParse(newPassword);
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? "Invalid password.");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: parsed.data });
      if (error) {
        toast.error("Could not update password.");
        return;
      }
      setNewPassword("");
      toast.success("Password updated.");
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage profile and accessibility preferences.</p>
      </div>

      <Tabs defaultValue="accessibility" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="accessibility">Accessibility</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="audio">Audio & Language</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
        </TabsList>

        <TabsContent value="accessibility">
          <Card>
            <CardHeader>
              <CardTitle>Accessibility</CardTitle>
              <CardDescription>{isSyncing ? "Saving..." : "Changes apply instantly."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Font size</Label>
                <Select
                  value={profile.font_size}
                  onValueChange={(value) => updateProfile({ font_size: value as AccessibilityProfile["font_size"] })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                    <SelectItem value="x-large">X-Large</SelectItem>
                  </SelectContent>
                </Select>
                <p className="rounded-lg border bg-muted/30 p-3 text-muted-foreground" style={previewStyle}>
                  This is a live preview for your selected font size and profile defaults.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Reading level default</Label>
                <div className="flex gap-2">
                  {(["basic", "standard", "advanced"] as const).map((level) => (
                    <Button
                      key={level}
                      type="button"
                      variant={profile.reading_level === level ? "default" : "outline"}
                      onClick={() => updateProfile({ reading_level: level })}
                    >
                      {level}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Color filter</Label>
                <Select
                  value={profile.color_filter}
                  onValueChange={(value) =>
                    updateProfile({ color_filter: value as AccessibilityProfile["color_filter"] })
                  }
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="protanopia">Protanopia</SelectItem>
                    <SelectItem value="deuteranopia">Deuteranopia</SelectItem>
                    <SelectItem value="tritanopia">Tritanopia</SelectItem>
                  </SelectContent>
                </Select>
                <div className="h-10 rounded-md bg-gradient-to-r from-primary via-violet to-coral" />
              </div>
              <div className="flex items-center gap-3">
                <Button type="button" variant={profile.dyslexia_font ? "default" : "outline"} onClick={() => updateProfile({ dyslexia_font: !profile.dyslexia_font })}>
                  Dyslexia Font
                </Button>
                <Button type="button" variant={profile.motion_reduction ? "default" : "outline"} onClick={() => updateProfile({ motion_reduction: !profile.motion_reduction })}>
                  Reduce Motion
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              {(["light", "dark", "high-contrast"] as const).map((theme) => (
                <button
                  key={theme}
                  className={`rounded-xl border p-4 text-left ${profile.theme === theme ? "border-primary" : "border-border"}`}
                  onClick={() => updateProfile({ theme, high_contrast: theme === "high-contrast" })}
                >
                  <p className="font-semibold capitalize">{theme}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="h-6 rounded bg-muted" />
                    <div className="h-6 rounded bg-card" />
                    <div className="h-6 rounded bg-primary/50" />
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audio">
          <Card>
            <CardHeader>
              <CardTitle>Audio & Language</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Default language</Label>
                <Input value={profile.language} onChange={(event) => updateProfile({ language: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>TTS speed: {profile.tts_speed.toFixed(1)}x</Label>
                <Slider
                  value={[profile.tts_speed]}
                  min={0.5}
                  max={2}
                  step={0.1}
                  onValueChange={([value]) => updateProfile({ tts_speed: value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Voice</Label>
                <Select value={profile.tts_voice} onValueChange={(value) => updateProfile({ tts_voice: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {voiceOptions.map((voice) => (
                      <SelectItem key={voice} value={voice}>
                        {voice}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={userEmail} disabled />
              </div>
              <div className="space-y-2">
                <Label>Full name</Label>
                <Input
                  value={fullName}
                  onChange={(event) => updateNameDebounced(event.target.value)}
                />
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Change password</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Update password</DialogTitle>
                    <DialogDescription>Enter a new password for your account.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3">
                    <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                    <Button onClick={handlePasswordChange} disabled={isUpdatingPassword}>
                      {isUpdatingPassword ? "Updating..." : "Save password"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy">
          <Card>
            <CardHeader>
              <CardTitle>Privacy</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={exportProfile}>
                Export profile
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (window.confirm("Reset accessibility settings to defaults?")) {
                    updateProfile(DEFAULT_ACCESSIBILITY_PROFILE);
                  }
                }}
              >
                Reset to defaults
              </Button>
              <Button variant="destructive" onClick={() => void signOut()}>
                Sign out
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
