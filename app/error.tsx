"use client";

import { useEffect } from "react";
import { sendClientError } from "@/lib/report-client-error";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    sendClientError({ error, kind: "error-boundary" });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EBF0F7] px-4 text-[#0F1F3D]">
      <div className="neu-raised max-w-md w-full rounded-3xl p-8 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0857C3]">
          Unexpected Error
        </p>
        <h2 className="text-xl font-semibold">Something went wrong</h2>
        <p className="text-sm text-[#4A6082]">
          An unexpected dashboard error occurred and has been reported for triage.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="neu-primary neu-pressable inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium text-white cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
