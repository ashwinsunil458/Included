import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { Document, Section, DocumentStatusInfo } from "@/types/database";
import { CONVERSION_STEPS } from "@/types/database";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const PROGRESS_BY_STATUS: Record<Document["status"], number> = {
  uploading: 5,
  parsing: 15,
  segmenting: 30,
  simplifying: 50,
  generating_audio: 70,
  creating_pack: 85,
  ready: 100,
  error: 0,
};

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

    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const document = data as Document;
    let currentStep = CONVERSION_STEPS.find((step) => step.id === document.status)?.label ?? "Processing";

    if (document.status === "ready") {
      currentStep = "Complete";
    } else if (document.status === "error") {
      currentStep = "Failed";
    } else if (document.status === "uploading") {
      currentStep = "Uploading file";
    }

    const statusInfo: DocumentStatusInfo = {
      status: document.status,
      progress_percentage: PROGRESS_BY_STATUS[document.status],
      current_step: currentStep,
      total_sections: document.total_sections,
      processed_sections: document.processed_sections,
      error_message: document.error_message,
    };

    void ({} as Section);

    return NextResponse.json({
      status: statusInfo.status,
      progress_percentage: statusInfo.progress_percentage,
      current_step: statusInfo.current_step,
      total_sections: statusInfo.total_sections,
      processed_sections: statusInfo.processed_sections,
      error_message: statusInfo.error_message,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
