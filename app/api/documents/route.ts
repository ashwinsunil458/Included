import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { Document, Section, DocumentStatusInfo } from "@/types/database";
import { CONVERSION_STEPS } from "@/types/database";

type CreateDocumentBody = {
  filename?: string;
  file_type?: "pdf" | "docx";
  file_size?: number;
  title?: string;
};

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const documents: Document[] = (data ?? []) as Document[];
    void (CONVERSION_STEPS && documents.length >= 0);
    void ({} as Section);
    void ({} as DocumentStatusInfo);

    return NextResponse.json({ documents });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateDocumentBody;
    const filename = body.filename?.trim();
    const fileType = body.file_type;
    const fileSize = body.file_size;
    const title = body.title?.trim();

    if (!filename) {
      return NextResponse.json({ error: "Filename is required" }, { status: 400 });
    }

    if (fileType !== "pdf" && fileType !== "docx") {
      return NextResponse.json({ error: "File type must be pdf or docx" }, { status: 400 });
    }

    if (typeof fileSize !== "number" || fileSize > 52_428_800) {
      return NextResponse.json({ error: "File size must be <= 50MB" }, { status: 400 });
    }

    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: inserted, error: insertError } = await supabase
      .from("documents")
      .insert({
        user_id: user.id,
        title: title || filename,
        filename,
        file_type: fileType,
        file_size: fileSize,
        status: "uploading",
        original_url: null,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      console.error("documents insert:", insertError);
      return NextResponse.json(
        {
          error: "Could not create document",
          details: insertError?.message ?? "insert failed",
        },
        { status: 500 },
      );
    }

    const storagePath = `${user.id}/${inserted.id}/${filename}`;
    const { data: signedData, error: signedError } = await supabase
      .storage
      .from("documents")
      .createSignedUploadUrl(storagePath);

    if (signedError || !signedData) {
      console.error("storage createSignedUploadUrl:", signedError);
      return NextResponse.json(
        {
          error: "Could not create upload URL",
          details: signedError?.message ?? "storage error",
        },
        { status: 500 },
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("documents")
      .update({ original_url: storagePath })
      .eq("id", inserted.id)
      .select("*")
      .single();

    if (updateError || !updated) {
      console.error("documents update original_url:", updateError);
      return NextResponse.json(
        {
          error: "Could not update document",
          details: updateError?.message ?? "update failed",
        },
        { status: 500 },
      );
    }

    const document: Document = updated as Document;

    return NextResponse.json({
      document,
      signed_url: signedData.signedUrl,
      token: signedData.token,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
