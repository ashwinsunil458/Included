import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = new Set(["mp3", "mp4", "wav", "m4a", "webm"]);

function isSupportedFile(file: File): boolean {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return Boolean(extension && SUPPORTED_EXTENSIONS.has(extension));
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

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const language = (formData.get("language") as string | null) || undefined;

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (!isSupportedFile(file)) {
      return NextResponse.json(
        { error: "File must be mp3, mp4, wav, m4a, or webm" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must be 25MB or less" },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const result = await transcribeAudio(buffer, file.name, language);

    return NextResponse.json({
      text: result.text,
      segments: result.segments,
    });
  } catch {
    return NextResponse.json({ error: "Transcription failed" }, { status: 500 });
  }
}
