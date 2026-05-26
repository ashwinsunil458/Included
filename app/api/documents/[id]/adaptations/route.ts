import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { Adaptation, ReadingLevel, Section } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

const LEVELS: ReadingLevel[] = ["basic", "standard", "advanced"];

function isReadingLevel(v: string | null): v is ReadingLevel {
  return v !== null && LEVELS.includes(v as ReadingLevel);
}

export async function GET(request: Request, { params }: Params) {
  try {
    const { id: documentId } = await params;
    const url = new URL(request.url);
    const levelParam = url.searchParams.get("level");

    if (!isReadingLevel(levelParam)) {
      return NextResponse.json({ error: "Query level must be basic, standard, or advanced" }, { status: 400 });
    }

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: doc, error: docError } = await supabase
      .from("documents")
      .select("id")
      .eq("id", documentId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (docError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
    if (!doc) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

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
      return NextResponse.json({ adaptations: [] as Adaptation[] });
    }

    const sectionIds = sections.map((s) => s.id);

    const { data: adapRows, error: adapError } = await supabase
      .from("adaptations")
      .select("*")
      .in("section_id", sectionIds)
      .eq("level", levelParam);

    if (adapError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const bySection = new Map((adapRows as Adaptation[] | null)?.map((a) => [a.section_id, a]) ?? []);

    const adaptations: Adaptation[] = sections
      .map((s) => bySection.get(s.id))
      .filter((a): a is Adaptation => Boolean(a));

    return NextResponse.json({ adaptations });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
