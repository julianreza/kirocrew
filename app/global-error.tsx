"use client";

import { useEffect } from "react";
import { sendClientError } from "@/lib/report-client-error";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    sendClientError({ error, kind: "global-error" });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#EBF0F7",
          color: "#0F1F3D",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "1rem",
        }}
      >
        <div
          style={{
            maxWidth: "28rem",
            width: "100%",
            backgroundColor: "#F3F6FB",
            borderRadius: "1.5rem",
            padding: "2rem",
            textAlign: "center",
            boxShadow: "8px 8px 20px rgba(15, 31, 61, 0.12), -8px -8px 20px #ffffff",
          }}
        >
          <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.25rem" }}>
            Something went wrong
          </h2>
          <p style={{ margin: "0 0 1.25rem", fontSize: "0.875rem", color: "#4A6082" }}>
            A critical application error occurred and has been reported for triage.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              backgroundColor: "#0857C3",
              color: "#ffffff",
              border: "none",
              borderRadius: "0.75rem",
              padding: "0.625rem 1.25rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
