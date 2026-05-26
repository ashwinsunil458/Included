import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { generateStudyPackDocx } from "@/lib/documents/generate-pack";
import type { Adaptation, Document, QuizQuestion, ReadingLevel, Section, StudyNotes, StudyPack } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

const READING_LEVELS: ReadingLevel[] = ["basic", "standard", "advanced"];

function isReadingLevel(v: unknown): v is ReadingLevel {
  return typeof v === "string" && READING_LEVELS.includes(v as ReadingLevel);
}

type PackSection = {
  title: string | null;
  raw_text: string;
  adaptations: Partial<
    Record<
      ReadingLevel,
      {
        simplified_text: string | null;
        study_notes: StudyNotes | null;
      }
    >
  >;
  study_notes: StudyNotes | null;
};

type PackContent = {
  document: { title: string | null; filename: string };
  sections: PackSection[];
  quiz: QuizQuestion[] | null;
};

async function assertDocumentOwner(
  supabase: Awaited<ReturnType<typeof createServerClient>>,
  documentId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { ok: false as const, response: NextResponse.json({ error: "Internal server error" }, { status: 500 }) };
  }
  if (!data) {
    return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { ok: true as const, document: data as Document };
}

function pickPrimaryStudyNotes(sectionPack: PackSection): StudyNotes | null {
  for (const level of READING_LEVELS) {
    const n = sectionPack.adaptations[level]?.study_notes;
    if (n && (n.summary || (n.key_points?.length ?? 0) > 0)) return n;
  }
  return null;
}

export async function GET(request: Request, { params }: Params) {
  try {
    const { id: documentId } = await params;
    const format = new URL(request.url).searchParams.get("format");
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const owner = await assertDocumentOwner(supabase, documentId, user.id);
    if (!owner.ok) return owner.response;

    const { data: row, error } = await supabase
      .from("study_packs")
      .select("*")
      .eq("document_id", documentId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!row) {
      if (format === "docx") {
        return NextResponse.json({ error: "No saved pack yet" }, { status: 404 });
      }
      return NextResponse.json({ study_pack: null, content: null });
    }

    const study_pack: StudyPack = {
      id: row.id,
      document_id: row.document_id,
      pack_url: row.pack_url,
      included_levels: (row.included_levels as ReadingLevel[]) ?? [],
      included_languages: (row.included_languages as string[]) ?? [],
      created_at: row.created_at,
    };

    let content: PackContent | null = null;
    if (row.pack_url && typeof row.pack_url === "string") {
      try {
        content = JSON.parse(row.pack_url) as PackContent;
      } catch {
        content = null;
      }
    }

    if (format === "docx") {
      if (!content) {
        return NextResponse.json({ error: "No saved pack yet" }, { status: 404 });
      }
      const buffer = await generateStudyPackDocx(content);
      const safeBase = (owner.document.filename || "study-pack")
        .replace(/[/\\?%*:|"<>]/g, "-")
        .replace(/\.[^.]+$/i, "");
      const filename = `${safeBase || "study-pack"}-study-pack.docx`;
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    return NextResponse.json({ study_pack, content });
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
      levels?: unknown;
      include_quiz?: unknown;
    };

    const levels: ReadingLevel[] = Array.isArray(body.levels)
      ? (body.levels.filter(isReadingLevel) as ReadingLevel[])
      : [...READING_LEVELS];

    const effectiveLevels = levels.length > 0 ? levels : [...READING_LEVELS];
    const includeQuiz = body.include_quiz === true;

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

    const sectionIds = sections.map((s) => s.id);
    const { data: adapRows, error: adapError } = await supabase
      .from("adaptations")
      .select("*")
      .in("section_id", sectionIds)
      .in("level", effectiveLevels);

    if (adapError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const bySectionLevel = new Map<string, Map<ReadingLevel, Adaptation>>();
    for (const row of (adapRows ?? []) as Adaptation[]) {
      if (!bySectionLevel.has(row.section_id)) {
        bySectionLevel.set(row.section_id, new Map());
      }
      bySectionLevel.get(row.section_id)!.set(row.level, row);
    }

    const packSections: PackSection[] = sections.map((s) => {
      const levelMap = bySectionLevel.get(s.id);
      const adaptations: PackSection["adaptations"] = {};
      for (const level of effectiveLevels) {
        const a = levelMap?.get(level);
        if (a) {
          adaptations[level] = {
            simplified_text: a.simplified_text,
            study_notes: a.study_notes,
          };
        }
      }
      const sectionPack: PackSection = {
        title: s.title,
        raw_text: s.raw_text,
        adaptations,
        study_notes: null,
      };
      sectionPack.study_notes = pickPrimaryStudyNotes(sectionPack);
      return sectionPack;
    });

    let quizQuestions: QuizQuestion[] | null = null;
    if (includeQuiz) {
      const { data: quizRow } = await supabase
        .from("quizzes")
        .select("questions")
        .eq("document_id", documentId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (quizRow?.questions) {
        quizQuestions = quizRow.questions as QuizQuestion[];
      }
    }

    const content: PackContent = {
      document: {
        title: owner.document.title,
        filename: owner.document.filename,
      },
      sections: packSections,
      quiz: quizQuestions,
    };

    const packJson = JSON.stringify(content);

    await supabase.from("study_packs").delete().eq("document_id", documentId);

    const { data: inserted, error: insError } = await supabase
      .from("study_packs")
      .insert({
        document_id: documentId,
        pack_url: packJson,
        included_levels: effectiveLevels,
        included_languages: [],
      })
      .select("*")
      .single();

    if (insError || !inserted) {
      return NextResponse.json({ error: "Failed to save study pack" }, { status: 500 });
    }

    const study_pack: StudyPack = {
      id: inserted.id,
      document_id: inserted.document_id,
      pack_url: inserted.pack_url,
      included_levels: (inserted.included_levels as ReadingLevel[]) ?? effectiveLevels,
      included_languages: (inserted.included_languages as string[]) ?? [],
      created_at: inserted.created_at,
    };

    return NextResponse.json({ study_pack, content });
  } catch {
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

    const { error } = await supabase.from("study_packs").delete().eq("document_id", documentId);

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
