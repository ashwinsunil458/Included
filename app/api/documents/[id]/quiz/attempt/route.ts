import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { QuizAttempt } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

async function assertDocumentOwner(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  documentId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { ok: false as const, response: NextResponse.json({ error: "Internal server error" }, { status: 500 }) };
  }
  if (!data) {
    return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { ok: true as const };
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id: documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const owner = await assertDocumentOwner(supabase, documentId, user.id);
    if (!owner.ok) return owner.response;

    const { data: quizRow, error: qError } = await supabase
      .from("quizzes")
      .select("id")
      .eq("document_id", documentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (qError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!quizRow) {
      return NextResponse.json({ attempts: [] });
    }

    const { data: rows, error: aError } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("quiz_id", quizRow.id)
      .eq("user_id", user.id)
      .order("completed_at", { ascending: false });

    if (aError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const attempts = (rows ?? []) as QuizAttempt[];
    return NextResponse.json({ attempts });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id: documentId } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const owner = await assertDocumentOwner(supabase, documentId, user.id);
    if (!owner.ok) return owner.response;

    const body = (await request.json()) as {
      quiz_id?: unknown;
      score?: unknown;
      total?: unknown;
      answers?: unknown;
    };

    if (typeof body.quiz_id !== "string" || !body.quiz_id) {
      return NextResponse.json({ error: "quiz_id is required" }, { status: 400 });
    }
    if (typeof body.score !== "number" || typeof body.total !== "number") {
      return NextResponse.json({ error: "score and total are required numbers" }, { status: 400 });
    }

    const { data: quizRow, error: qError } = await supabase
      .from("quizzes")
      .select("id, document_id")
      .eq("id", body.quiz_id)
      .maybeSingle();

    if (qError || !quizRow) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    if (quizRow.document_id !== documentId) {
      return NextResponse.json({ error: "Quiz does not belong to this document" }, { status: 403 });
    }

    const answers =
      body.answers && typeof body.answers === "object" && !Array.isArray(body.answers)
        ? (body.answers as Record<string, string>)
        : {};

    const { data: inserted, error: insError } = await supabase
      .from("quiz_attempts")
      .insert({
        quiz_id: body.quiz_id,
        user_id: user.id,
        score: Math.floor(body.score),
        total: Math.floor(body.total),
        answers,
      })
      .select("*")
      .single();

    if (insError || !inserted) {
      return NextResponse.json({ error: "Failed to save attempt" }, { status: 500 });
    }

    const attempt = inserted as QuizAttempt;
    return NextResponse.json({ attempt });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
