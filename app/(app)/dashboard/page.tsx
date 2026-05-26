import Link from "next/link";
import { redirect } from "next/navigation";
import { DisabilityBanner } from "@/components/app-shell/disability-banner";
import { QuickActions } from "@/components/app-shell/quick-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { createServerClient } from "@/lib/supabase/server";
import { getDashboardStats, getGreeting } from "@/lib/docs";
import type { Document } from "@/types/database";
import { StatusPill } from "@/components/ui/status-pill";
import { relativeTime } from "@/lib/utils";

function rowTitle(doc: Document): string {
  const full = doc.title || doc.filename;
  if (full.length <= 40) return full;
  return `${full.slice(0, 40)}...`;
}

export default async function DashboardPage() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const stats = await getDashboardStats(user.id);

  const greeting = getGreeting(profile?.full_name?.split(" ")[0]);

  return (
    <div className="space-y-8">
      <DisabilityBanner />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Overview</h1>
          <p className="text-muted-foreground mt-1">{greeting}</p>
        </div>
        <Link href="/library">
          <Button>Go to Library</Button>
        </Link>
      </div>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader><CardTitle>Items Processed</CardTitle></CardHeader>
          <CardContent><CountUp end={stats.totalDocuments} className="text-3xl font-bold" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Last 7 Days</CardTitle></CardHeader>
          <CardContent><CountUp end={stats.documentsThisWeek} className="text-3xl font-bold" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Study Packs Created</CardTitle></CardHeader>
          <CardContent><CountUp end={stats.studyPacksCreated} className="text-3xl font-bold" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Quizzes Completed</CardTitle></CardHeader>
          <CardContent><CountUp end={stats.quizzesCompleted} className="text-3xl font-bold" /></CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickActions firstReadyDocumentId={stats.firstReadyDocumentId} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentDocuments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent activity</p>
          ) : (
            <ul className="space-y-2">
              {stats.recentDocuments.map((doc) => (
                <li
                  key={doc.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm"
                >
                  <span className="min-w-0 flex-1 font-medium truncate">
                    {rowTitle(doc)}
                  </span>
                  <StatusPill status={doc.status} />
                  <span className="text-xs text-muted-foreground">
                    {relativeTime(doc.updated_at)}
                  </span>
                  <Link
                    href={`/read/${doc.id}`}
                    className="text-xs font-medium text-primary hover:underline shrink-0"
                  >
                    View →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
