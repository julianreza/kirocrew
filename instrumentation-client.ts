import { sendClientError } from "@/lib/report-client-error";

if (typeof window !== "undefined") {
  try {
    window.addEventListener("error", (event) => {
      sendClientError({
        error: event.error ?? event.message,
        kind: "window-error",
      });
    });

    window.addEventListener("unhandledrejection", (event) => {
      sendClientError({
        error: event.reason,
        kind: "unhandled-rejection",
      });
    });
  } catch {
    // Keep client instrumentation isolated from app boot.
  }
}
