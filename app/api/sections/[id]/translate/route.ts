import { NextResponse } from "next/server";
import { translateText } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";
import type { ReadingLevel, Section, Translation } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

type SectionWithDocument = Section & {
  documents?: { user_id: string } | { user_id: string }[] | null;
};

type TranslateBody = {
  target_language?: string;
  source_language?: string;
  level?: unknown;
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
    const language = new URL(request.url).searchParams.get("language");

    if (!language) {
      return NextResponse.json({ error: "Language is required" }, { status: 400 });
    }

    const result = await getSectionWithOwnership(id);

    if ("response" in result) {
      return result.response;
    }

    const { data, error } = await result.supabase
      .from("translations")
      .select("*")
      .eq("section_id", id)
      .eq("language_code", language)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ translation: (data as Translation | null) ?? null });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as TranslateBody;
    const targetLanguage = body.target_language?.trim();

    if (!targetLanguage) {
      return NextResponse.json({ error: "Target language is required" }, { status: 400 });
    }

    if (body.level !== undefined && !isReadingLevel(body.level)) {
      return NextResponse.json({ error: "Invalid reading level" }, { status: 400 });
    }

    const result = await getSectionWithOwnership(id);

    if ("response" in result) {
      return result.response;
    }

    const { supabase, section } = result;

    const { data: existing, error: existingError } = await supabase
      .from("translations")
      .select("*")
      .eq("section_id", id)
      .eq("language_code", targetLanguage)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (existing) {
      return NextResponse.json({ translation: existing as Translation });
    }

    let text = section.raw_text;

    if (body.level) {
      const { data: adaptation, error: adaptationError } = await supabase
        .from("adaptations")
        .select("simplified_text")
        .eq("section_id", id)
        .eq("level", body.level)
        .maybeSingle();

      if (adaptationError) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
      }

      if (adaptation?.simplified_text) {
        text = adaptation.simplified_text;
      }
    }

    const translatedText = await translateText(
      text,
      targetLanguage,
      body.source_language,
    );

    const { data: translation, error: upsertError } = await supabase
      .from("translations")
      .upsert(
        {
          section_id: id,
          language_code: targetLanguage,
          translated_text: translatedText,
        },
        { onConflict: "section_id,language_code" },
      )
      .select("*")
      .single();

    if (upsertError || !translation) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ translation: translation as Translation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
