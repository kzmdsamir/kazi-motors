"use client";

import Link from "next/link";
import { LogoMark } from "@/components/Logo";

/**
 * Global error boundary — renders its own <html>/<body> because the
 * root layout itself may have failed. Branded, never Next's bare page.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#0B0D10",
          color: "#F8FAFC",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: 560 }}>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <LogoMark size={72} />
            </div>
            <p
              style={{
                marginTop: 24,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "#E61E2A",
              }}
            >
              Something went wrong
            </p>
            <h1 style={{ fontSize: 32, fontWeight: 800, margin: "8px 0 0" }}>
              KZ MOTORS hit a bump
            </h1>
            <p style={{ color: "#9CA3AF", lineHeight: 1.6 }}>
              The app could not start properly. Try loading it again — or
              come back in a few minutes.
            </p>
            <div
              style={{
                marginTop: 32,
                display: "flex",
                gap: 12,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={() => reset()}
                style={{
                  background: "#E61E2A",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "12px 20px",
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
              <Link
                href="/"
                style={{
                  border: "1px solid #262B35",
                  borderRadius: 8,
                  padding: "12px 20px",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#F8FAFC",
                  textDecoration: "none",
                }}
              >
                Back to homepage
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
