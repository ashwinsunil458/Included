import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ success: false, message: "Voice preview coming soon." }, { status: 501 });
}
