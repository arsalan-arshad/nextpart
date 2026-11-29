import { NextResponse, type NextRequest } from "next/server";
import { markPng } from "@/src/server/og/mark";

const SIZES = new Set([192, 512]);

export async function GET(request: NextRequest, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new NextResponse("Not found", { status: 404 });
  return markPng(size, request.nextUrl.searchParams.get("maskable") === "1");
}
