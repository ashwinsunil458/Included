import { NextResponse } from "next/server";
import { generateTTS } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";

type Body = {
  text?: unknown;
  speed?: unknown;
  voice_id?: unknown;
};

function detectAudioContentType(buffer: Buffer): string | null {
  if (buffer.subarray(0, 3).toString("utf8") === "ID3") return "audio/mpeg";
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (buffer.subarray(0, 4).toString("utf8") === "RIFF") return "audio/wav";
  if (buffer.subarray(4, 8).toString("utf8") === "ftyp") return "audio/mp4";
  return null;
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as Body;
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim()) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const speed = typeof body.speed === "number" && Number.isFinite(body.speed) ? body.speed : 1;
    const voiceId =
      typeof body.voice_id === "string" && body.voice_id.trim() ? body.voice_id.trim() : undefined;

    const audioBuffer = await generateTTS(text, {
      voice_id: voiceId,
      speed,
    });

    const contentType = detectAudioContentType(audioBuffer);
    if (!contentType) {
      return NextResponse.json({ error: "Generated audio is not playable" }, { status: 500 });
    }

    const base64Audio = audioBuffer.toString("base64");
    const audioDataUrl = `data:${contentType};base64,${base64Audio}`;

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
