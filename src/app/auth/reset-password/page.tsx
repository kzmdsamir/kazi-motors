"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";

/**
 * Set a new password after following a recovery link.
 *
 * Reached from /auth/confirm, which verifies the emailed token and signs
 * the user in with a short recovery session. If there is no session
 * (link expired, already used, or opened in another browser), the page
 * says so and points back to the login page to request a fresh link.
 */
function ResetPasswordForm() {
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setSessionChecked(true);
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      setHasSession(Boolean(data.user));
      setSessionChecked(true);
    });
  }, []);

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          Sign-in is not set up yet
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Supabase Auth is not configured on this deployment yet.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          Back to homepage
        </Link>
      </div>
    );
  }

  if (!sessionChecked) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
        Checking your reset link…
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          This reset link has expired or was already used
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Reset links work once and last 60 minutes. Request a fresh one from
          the sign-in page and open it in this browser.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          Back to sign-in
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          Your password is set
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Sign in with your email and the new password to open the admin
          console.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          Sign in now
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Choose a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Sign-in is not configured on this deployment.");
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });
    setBusy(false);
    if (updateError) {
      setError(
        "Could not set the password — the link may have expired. Request a fresh one from the sign-in page.",
      );
      return;
    }
    setDone(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-subtle bg-surface p-6"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          New password
        </span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      <label className="mt-4 block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          Confirm new password
        </span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Type it again"
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-crimson/40 bg-crimson/10 px-3 py-2.5 text-sm font-semibold text-crimson"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-lg bg-crimson px-4 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
      >
        {busy ? "Setting password…" : "Set new password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-4 py-12">
      <LogoMark size={64} />
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-primary">
        Set a new password
      </h1>
      <p className="mt-1 text-center text-sm text-secondary">
        For your KZ MOTORS admin account
      </p>
      <div className="mt-6 w-full">
        <Suspense
          fallback={
            <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
              Loading…
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
      <Link
        href="/login"
        className="mt-6 text-sm font-semibold text-secondary hover:text-primary hover:underline"
      >
        ← Back to sign-in
      </Link>
    </main>
  );
}
