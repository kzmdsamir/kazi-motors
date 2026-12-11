import type { Metadata } from "next";

/** Sign-in is a private utility page — never indexed. */
export const metadata: Metadata = {
  title: "Sign in | KZ MOTORS",
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
