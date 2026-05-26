import { NextResponse } from "next/server";
import { generateTTS } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";
import type { ReadingLevel, Section } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

type SectionWithDocument = Section & {
  documents?: { user_id: string } | { user_id: string }[] | null;
};

type TTSRequestBody = {
  level?: unknown;
  voice_id?: string;
  speed?: number;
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

function detectAudioContentType(buffer: Buffer): string | null {
  if (buffer.subarray(0, 3).toString("utf8") === "ID3") return "audio/mpeg";
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (buffer.subarray(0, 4).toString("utf8") === "RIFF") return "audio/wav";
  if (buffer.subarray(4, 8).toString("utf8") === "ftyp") return "audio/mp4";
  return null;
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as TTSRequestBody;
    const level = body.level;

    if (level !== undefined && !isReadingLevel(level)) {
      return NextResponse.json({ error: "Invalid reading level" }, { status: 400 });
    }

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: sectionData, error: sectionError } = await supabase
      .from("sections")
      .select("*, documents!inner(user_id)")
      .eq("id", id)
      .maybeSingle();

    if (sectionError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!sectionData) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const section = sectionData as SectionWithDocument;

    if (getDocumentUserId(section) !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let text = section.raw_text;
    let adaptationId: string | null = null;

    if (level) {
      const { data: adaptation, error: adaptationError } = await supabase
        .from("adaptations")
        .select("id, simplified_text, audio_url")
        .eq("section_id", id)
        .eq("level", level)
        .maybeSingle();

      if (adaptationError) {
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
      }

      if (adaptation?.simplified_text) {
        text = adaptation.simplified_text;
      }

      adaptationId = adaptation?.id ?? null;
    }

    const audioBuffer = await generateTTS(text, {
      voice_id: body.voice_id,
      speed: body.speed,
    });

    const contentType = detectAudioContentType(audioBuffer);

    if (!contentType) {
      return NextResponse.json({ error: "Generated audio is not playable" }, { status: 500 });
    }

    const base64Audio = audioBuffer.toString("base64");
    const audioDataUrl = `data:${contentType};base64,${base64Audio}`;

    if (level && adaptationId) {
      const { error: updateError } = await supabase
        .from("adaptations")
        .update({ audio_url: audioDataUrl })
        .eq("id", adaptationId);

      if (updateError) {
        return NextResponse.json({ error: "Failed to save audio URL" }, { status: 500 });
      }
    }

    return NextResponse.json({
      audio_url: audioDataUrl,
      audio_base64: base64Audio,
      content_type: contentType,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
