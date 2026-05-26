import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { parseDocument, segmentDocument } from "@/lib/documents";

type Params = { params: Promise<{ id: string }> };

function detectFileType(filename: string): "pdf" | "docx" | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) return "docx";
  return null;
}

export async function POST(_request: Request, context: Params) {
  const { id } = await context.params;
  const supabase = await createServerClient();

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: document, error: documentError } = await adminClient
      .from("documents")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (documentError) {
      throw new Error("Failed to fetch document");
    }

    if (!document) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (document.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (document.status === "ready") {
      return NextResponse.json({
        message: "Already converted",
        sections_count: document.total_sections,
      });
    }

    await adminClient
      .from("documents")
      .update({ status: "parsing" })
      .eq("id", id);

    const storagePath = `${user.id}/${id}/${document.filename}`;
    const { data: fileData, error: downloadError } = await adminClient.storage
      .from("documents")
      .download(storagePath);

    if (downloadError || !fileData) {
      throw new Error("Failed to download file from storage");
    }

    const arrayBuffer = await fileData.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fileType =
      (document.file_type as "pdf" | "docx" | null) ?? detectFileType(document.filename);
    if (!fileType) {
      throw new Error("Unsupported document type");
    }

    const rawText = await parseDocument(buffer, fileType);

    await adminClient
      .from("documents")
      .update({ status: "segmenting" })
      .eq("id", id);

    const sections = segmentDocument(rawText);

    await adminClient
      .from("documents")
      .update({ status: "simplifying" })
      .eq("id", id);

    const sectionRows = sections.map((s) => ({
      document_id: id,
      order_index: s.order_index,
      title: s.title,
      raw_text: s.content,
      word_count: s.word_count,
    }));

    await adminClient.from("sections").insert(sectionRows);

    await adminClient
      .from("documents")
      .update({
        status: "ready",
        total_sections: sections.length,
        processed_sections: sections.length,
      })
      .eq("id", id);

    return NextResponse.json({
      success: true,
      sections_count: sections.length,
    });
  } catch (error) {
    console.error(error);

    await adminClient
      .from("documents")
      .update({
        status: "error",
        error_message:
          error instanceof Error ? error.message : "Unknown error occurred",
      })
      .eq("id", id);

    return NextResponse.json(
      {
        error: "Conversion failed",
        details:
          error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 },
    );
  }
}
