import { NextResponse } from "next/server";
import { getSystemHealth } from "@/lib/system/health";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getSystemHealth(), { headers: { "cache-control": "private, max-age=30" } });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
