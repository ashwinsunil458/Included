import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user?.id ?? "")
      .maybeSingle();

    const shouldOnboard = data?.onboarding_completed !== true;
    const fallbackPath = shouldOnboard ? "/onboarding" : "/dashboard";
    const redirectPath = next && next.startsWith("/") ? next : fallbackPath;
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  return NextResponse.redirect(new URL("/login", request.url));
}
