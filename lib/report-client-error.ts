"use client";

const sentSignatures = new Set<string>();
const MAX_CLIENT_DEDUP = 30;

export interface ClientErrorInput {
  error: unknown;
  kind?: "error-boundary" | "global-error" | "window-error" | "unhandled-rejection";
}

function extractErrorDetails(error: unknown): {
  message: string;
  digest?: string;
} {
  if (error instanceof Error) {
    const digest =
      "digest" in error && typeof (error as { digest?: unknown }).digest === "string"
        ? (error as { digest: string }).digest
        : undefined;
    return { message: error.message || error.name || "Unknown client error", digest };
  }
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    const message =
      typeof record.message === "string" && record.message.trim()
        ? record.message
        : String(error);
    const digest = typeof record.digest === "string" ? record.digest : undefined;
    return { message, digest };
  }
  return { message: String(error || "Unknown client error") };
}

export function sendClientError({ error, kind = "window-error" }: ClientErrorInput): void {
  try {
    if (typeof window === "undefined") return;

    const { message, digest } = extractErrorDetails(error);
    const path = `${window.location.pathname}${window.location.search}`;
    const signature = `${kind}:${path}:${message.slice(0, 120)}`;

    if (sentSignatures.has(signature)) return;
    if (sentSignatures.size >= MAX_CLIENT_DEDUP) {
      const oldest = sentSignatures.values().next().value;
      if (oldest !== undefined) sentSignatures.delete(oldest);
    }
    sentSignatures.add(signature);

    void fetch("/api/report-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        message: message.slice(0, 1000),
        path: path.slice(0, 250),
        digest,
        kind,
      }),
    }).catch(() => {
      // Never let error reporting trigger another unhandled rejection.
    });
  } catch {
    // Ignore client reporting failures.
  }
}
