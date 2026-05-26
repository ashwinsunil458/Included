import { createServerClient } from "@/lib/supabase/server"
import type { Document, DashboardStats } from "@/types/database"

export async function getDashboardStats(
  userId: string,
): Promise<DashboardStats> {
  const supabase = await createServerClient()

  const weekAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000,
  ).toISOString()

  const [
    totalResult,
    weekResult,
    packsResult,
    recentResult,
    firstReadyResult,
    docIdRows,
  ] = await Promise.all([
    supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),

    supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", weekAgo),

    supabase
      .from("study_packs")
      .select("id, documents!inner(user_id)", { count: "exact", head: true })
      .eq("documents.user_id", userId),

    supabase
      .from("documents")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(5),

    supabase
      .from("documents")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "ready")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),

    supabase.from("documents").select("id").eq("user_id", userId),
  ])

  const docIds = (docIdRows.data ?? []).map((r) => r.id)

  let quizzesCompleted = 0
  if (docIds.length > 0) {
    const quizzesResult = await supabase
      .from("quizzes")
      .select("id", { count: "exact", head: true })
      .in("document_id", docIds)
    quizzesCompleted = quizzesResult.count ?? 0
  }

  return {
    totalDocuments: totalResult.count ?? 0,
    documentsThisWeek: weekResult.count ?? 0,
    studyPacksCreated: packsResult.count ?? 0,
    quizzesCompleted,
    recentDocuments: (recentResult.data as Document[]) ?? [],
    firstReadyDocumentId: firstReadyResult.data?.id ?? null,
  }
}

export function getGreeting(name?: string): string {
  const hour = new Date().getHours()
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const nameStr = name ? `, ${name}` : ""
  return `${timeGreeting}${nameStr}`
}
