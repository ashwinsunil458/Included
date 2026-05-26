import { NextResponse } from "next/server";
import { extractVisualPrompts, generateImage } from "@/lib/ai";
import { createServerClient } from "@/lib/supabase/server";
import type { Section } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

type SectionWithDocument = Section & {
  documents?: { user_id: string } | { user_id: string }[] | null;
};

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
      response: NextResponse.json({ error: "Internal server error" }, { status: 500 }),
    };
  }

  if (!data) {
    return {
      response: NextResponse.json({ error: "Not found" }, { status: 404 }),
    };
  }

  const section = data as SectionWithDocument;

  if (getDocumentUserId(section) !== user.id) {
    return {
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { section };
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      adapted_text?: unknown;
      level?: unknown;
    };

    const adaptedText = typeof body.adapted_text === "string" ? body.adapted_text : "";
    if (!adaptedText.trim()) {
      return NextResponse.json({ error: "adapted_text is required" }, { status: 400 });
    }

    const result = await getSectionWithOwnership(id);
    if ("response" in result) {
      return result.response;
    }

    const visuals = extractVisualPrompts(adaptedText);

    if (visuals.length === 0) {
      const fallbackMatch = adaptedText.match(/\[VISUAL[^\]]*\]/gi) || [];

      return NextResponse.json({
        images: [],
        debug: {
          text_length: adaptedText.length,
          fallback_found: fallbackMatch,
        },
        message: "No visuals to generate",
      });
    }

    const limitedVisuals = visuals.slice(0, 3);

    const imageResults = await Promise.allSettled(
      limitedVisuals.map(async (v) => {
        try {
          const url = await generateImage(v.prompt);
          return {
            placeholder: v.placeholder,
            prompt: v.prompt,
            url,
          };
        } catch (err) {
          console.error("[generate-images] Image generation failed:", err);
          throw err;
        }
      }),
    );

    const successful = imageResults
      .filter((r): r is PromiseFulfilledResult<{ placeholder: string; prompt: string; url: string }> => r.status === "fulfilled")
      .map((r) => r.value);

    return NextResponse.json({
      images: successful,
      total_attempted: limitedVisuals.length,
      total_succeeded: successful.length,
      failures: imageResults
        .filter((r): r is PromiseRejectedResult => r.status === "rejected")
        .map((r) => ({
          reason: r.reason instanceof Error ? r.reason.message : String(r.reason ?? "Unknown error"),
        })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
