import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { Document, Section, DocumentStatusInfo } from "@/types/database";
import { CONVERSION_STEPS } from "@/types/database";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: document, error: documentError } = await supabase
      .from("documents")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (documentError) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!document) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { data, error } = await supabase
      .from("sections")
      .select("*")
      .eq("document_id", id)
      .order("order_index", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const sections: Section[] = (data ?? []) as Section[];
    void (CONVERSION_STEPS && sections.length >= 0);
    void ({} as Document);
    void ({} as DocumentStatusInfo);

    return NextResponse.json({ sections });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
