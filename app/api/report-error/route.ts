import { NextRequest, NextResponse } from "next/server";
import { reportServerError } from "@/lib/report-server-error";

const ALLOWED_KINDS = new Set([
  "error-boundary",
  "global-error",
  "window-error",
  "unhandled-rejection",
]);

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Cross-origin error reports are not allowed" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Expected a JSON object" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const message = typeof record.message === "string" ? record.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const rawPath = typeof record.path === "string" && record.path.startsWith("/")
    ? record.path.trim()
    : "/";
  const digest = typeof record.digest === "string" && record.digest.trim()
    ? record.digest.trim().slice(0, 80)
    : undefined;
  const kind = typeof record.kind === "string" && ALLOWED_KINDS.has(record.kind)
    ? record.kind
    : "window-error";

  const result = await reportServerError({
    message: message.slice(0, 1000),
    method: "CLIENT",
    path: rawPath.slice(0, 250),
    routePath: rawPath.split("?")[0].slice(0, 200) || "/",
    routeType: kind,
    statusCode: 500,
    digest,
    source: "client-error",
  });

  return NextResponse.json({ ok: true, skipped: result.skipped }, { status: 202 });
}
