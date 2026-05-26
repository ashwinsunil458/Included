import { NextResponse } from "next/server";
import { generateQuiz } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";
import type { Adaptation, Quiz, QuizQuestion, ReadingLevel, Section } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

const READING_LEVELS: ReadingLevel[] = ["basic", "standard", "advanced"];

function isReadingLevel(v: unknown): v is ReadingLevel {
  return typeof v === "string" && READING_LEVELS.includes(v as ReadingLevel);
}

async function assertDocumentOwner(supabase: Awaited<ReturnType<typeof createServerClient>>, documentId: string, userId: string) {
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

    const { data: quizRow, error } = await supabase
      .from("quizzes")
      .select("*")
      .eq("document_id", documentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!quizRow) {
      return NextResponse.json({ quiz: null });
    }

    const quiz: Quiz = {
      id: quizRow.id,
      document_id: quizRow.document_id,
      questions: (quizRow.questions as QuizQuestion[]) ?? [],
      created_at: quizRow.created_at,
      updated_at: quizRow.updated_at ?? quizRow.created_at,
    };

    return NextResponse.json({ quiz });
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
      question_count?: unknown;
      use_simplified?: unknown;
      level?: unknown;
    };

    const questionCount =
      typeof body.question_count === "number" && body.question_count > 0 && body.question_count <= 50
        ? Math.floor(body.question_count)
        : 10;

    const useSimplified = body.use_simplified === true;
    const level: ReadingLevel | null = isReadingLevel(body.level) ? body.level : null;

    const { data: sectionRows, error: secError } = await supabase
      .from("sections")
      .select("*")
      .eq("document_id", documentId)
      .order("order_index", { ascending: true });

    if (secError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const sections = (sectionRows ?? []) as Section[];
    if (sections.length === 0) {
      return NextResponse.json({ error: "No sections for this document" }, { status: 400 });
    }

    let adaptationBySection = new Map<string, Adaptation>();

    if (useSimplified && level) {
      const sectionIds = sections.map((s) => s.id);
      const { data: adapRows, error: adapError } = await supabase
        .from("adaptations")
        .select("*")
        .in("section_id", sectionIds)
        .eq("level", level);

      if (adapError) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
      }

      adaptationBySection = new Map(
        (adapRows as Adaptation[] | null)?.map((a) => [a.section_id, a]) ?? [],
      );
    }

    const quizInput = sections.map((s) => {
      const adap = adaptationBySection.get(s.id);
      const text =
        useSimplified && level && adap?.simplified_text?.trim()
          ? adap.simplified_text
          : s.raw_text;
      return { title: s.title, text };
    });

    const questions = await generateQuiz(quizInput, questionCount);

    const { data: existing } = await supabase
      .from("quizzes")
      .select("id")
      .eq("document_id", documentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let saved: { id: string; document_id: string; questions: unknown; created_at: string; updated_at: string } | null = null;

    if (existing?.id) {
      const { data: updated, error: upError } = await supabase
        .from("quizzes")
        .update({ questions, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .select("*")
        .single();

      if (upError || !updated) {
        return NextResponse.json({ error: "Failed to save quiz" }, { status: 500 });
      }
      saved = updated;
    } else {
      const { data: inserted, error: insError } = await supabase
        .from("quizzes")
        .insert({ document_id: documentId, questions })
        .select("*")
        .single();

      if (insError || !inserted) {
        return NextResponse.json({ error: "Failed to save quiz" }, { status: 500 });
      }
      saved = inserted;
    }

    if (!saved) {
      return NextResponse.json({ error: "Failed to save quiz" }, { status: 500 });
    }

    const quiz: Quiz = {
      id: saved.id,
      document_id: saved.document_id,
      questions: (saved.questions as QuizQuestion[]) ?? [],
      created_at: saved.created_at,
      updated_at: saved.updated_at ?? saved.created_at,
    };

    return NextResponse.json({ quiz });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Internal server error";
    if (message.includes("parse") || message.includes("OpenRouter")) {
      return NextResponse.json({ error: message }, { status: 502 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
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

    const { error } = await supabase.from("quizzes").delete().eq("document_id", documentId);

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
