import { NextResponse } from "next/server";
import { generateStudyNotes, simplifyText, type SimplifyTextOptions } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";
import type { Adaptation, ReadingLevel, Section } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

type AdaptOptions = {
  simplify_language?: boolean;
  shorten_sentences?: boolean;
  add_definitions?: boolean;
  add_summaries?: boolean;
  add_examples?: boolean;
  suggest_visuals?: boolean;
};

type SectionWithDocument = Section & {
  documents?: { user_id: string } | { user_id: string }[] | null;
};

const READING_LEVELS: ReadingLevel[] = ["basic", "standard", "advanced"];

function isReadingLevel(level: unknown): level is ReadingLevel {
  return typeof level === "string" && READING_LEVELS.includes(level as ReadingLevel);
}

function getDocumentUserId(section: SectionWithDocument): string | null {
  const document = Array.isArray(section.documents)
    ? section.documents[0]
    : section.documents;

  return document?.user_id ?? null;
}

function normalizeAdaptOptions(raw: AdaptOptions | undefined): SimplifyTextOptions {
  return {
    simplify_language: raw?.simplify_language !== false,
    shorten_sentences: raw?.shorten_sentences !== false,
    add_definitions: Boolean(raw?.add_definitions),
    add_summaries: Boolean(raw?.add_summaries),
    add_examples: raw?.add_examples !== false,
    suggest_visuals: Boolean(raw?.suggest_visuals),
  };
}

async function getSectionWithOwnership(id: string) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      supabase,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { data, error } = await supabase
    .from("sections")
    .select("*, documents!inner(user_id)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return {
      supabase,
      response: NextResponse.json({ error: "Internal server error" }, { status: 500 }),
    };
  }

  if (!data) {
    return {
      supabase,
      response: NextResponse.json({ error: "Not found" }, { status: 404 }),
    };
  }

  const section = data as SectionWithDocument;

  if (getDocumentUserId(section) !== user.id) {
    return {
      supabase,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { supabase, section };
}

export async function GET(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const url = new URL(request.url);
    const level = url.searchParams.get("level");

    if (!isReadingLevel(level)) {
      return NextResponse.json({ error: "Invalid reading level" }, { status: 400 });
    }

    const result = await getSectionWithOwnership(id);

    if ("response" in result) {
      return result.response;
    }

    const { data, error } = await result.supabase
      .from("adaptations")
      .select("*")
      .eq("section_id", id)
      .eq("level", level)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ adaptation: (data as Adaptation | null) ?? null });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      level?: unknown;
      options?: AdaptOptions;
    };
    const level = body.level;

    if (!isReadingLevel(level)) {
      return NextResponse.json({ error: "Invalid reading level" }, { status: 400 });
    }

    const adaptOptions = normalizeAdaptOptions(body.options);

    const useCache =
      !adaptOptions.add_definitions &&
      !adaptOptions.add_summaries &&
      !adaptOptions.suggest_visuals;

    const result = await getSectionWithOwnership(id);

    if ("response" in result) {
      return result.response;
    }

    const { supabase, section } = result;

    if (useCache) {
      const { data: existing, error: existingError } = await supabase
        .from("adaptations")
        .select("*")
        .eq("section_id", id)
        .eq("level", level)
        .maybeSingle();

      if (existingError) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
      }

      if (existing) {
        return NextResponse.json({ adaptation: existing as Adaptation });
      }
    }

    const [simplifiedText, studyNotes] = await Promise.all([
      simplifyText(section.raw_text, level, adaptOptions),
      generateStudyNotes(section.raw_text, section.title ?? undefined),
    ]);

    const { data: adaptation, error: upsertError } = await supabase
      .from("adaptations")
      .upsert(
        {
          section_id: id,
          level,
          simplified_text: simplifiedText,
          study_notes: studyNotes,
          glossary: studyNotes.glossary,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "section_id,level" },
      )
      .select("*")
      .single();

    if (upsertError || !adaptation) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ adaptation: adaptation as Adaptation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
