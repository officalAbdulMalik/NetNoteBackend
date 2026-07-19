"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Lock, ShieldAlert } from "lucide-react";

/**
 * Self-service account deletion.
 *
 * Two entry paths:
 *   A. From the mobile app (Flutter webview) — the app passes the user's JWT in
 *      the URL fragment (`#token=...`). We validate it, show the user as already
 *      signed in, and go straight to the reason + confirm step.
 *   B. Direct web access — the user signs in with email + password first.
 *
 * API calls:
 *   GET    {API_BASE}/api/auth/me      -> validate token, load the signed-in user
 *   POST   {API_BASE}/api/auth/signin  -> email/password sign-in (path B)
 *   DELETE {API_BASE}/api/auth/me      -> permanently delete account + all data
 *                                          body: { reason, details }
 */
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "https://net-note-backend.vercel.app";

const inputBase =
  "w-full rounded-xl border bg-surface px-4 py-3 text-foreground placeholder:text-muted/70 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

const deletedItems = [
  "Your profile and login credentials",
  "All children you created and their full history",
  "Feeding, sleep & activity logs",
  "Milestones, growth records and vaccines",
  "Appointments, visit prep and AI health insights",
  "Caregiver invites, family members and notifications",
];

const reasons: { value: string; label: string }[] = [
  { value: "", label: "Select a reason (optional)" },
  { value: "not_useful", label: "It wasn't useful for me" },
  { value: "too_complicated", label: "It was too complicated to use" },
  { value: "missing_features", label: "It was missing features I needed" },
  { value: "privacy_concerns", label: "Privacy concerns" },
  { value: "switched_app", label: "I switched to another app" },
  { value: "no_longer_needed", label: "I no longer need it" },
  { value: "other", label: "Other" },
];

type Step = "signin" | "confirm" | "done";

/**
 * Notify a hosting native app (Flutter webview) that deletion finished, so it
 * can clear the local session and route the user out. Supports both
 * `webview_flutter` (JavaScriptChannel named "AccountDeletion") and
 * `flutter_inappwebview` (callHandler). No-op in a normal browser.
 */
function notifyNativeDeleted() {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    AccountDeletion?: { postMessage: (m: string) => void };
    flutter_inappwebview?: { callHandler: (name: string, ...args: unknown[]) => void };
  };
  try {
    w.AccountDeletion?.postMessage("deleted");
    w.flutter_inappwebview?.callHandler("AccountDeletion", "deleted");
  } catch {
    /* ignore — not running inside a native webview */
  }
}

/** Pull a JWT out of the URL fragment (preferred) or query string. */
function readTokenFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const fromQuery = new URLSearchParams(window.location.search);
  return (
    fromHash.get("token") ||
    fromHash.get("access_token") ||
    fromQuery.get("token") ||
    null
  );
}

export function DeleteAccountFlow() {
  const [step, setStep] = useState<Step>("signin");
  const [booting, setBooting] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signinError, setSigninError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [accountEmail, setAccountEmail] = useState("");
  const [accountName, setAccountName] = useState("");

  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canDelete = confirmText.trim().toUpperCase() === "DELETE";

  // On mount: if the app handed us a token in the URL, validate it and jump
  // straight to the confirmation step as an already-signed-in user.
  useEffect(() => {
    const urlToken = readTokenFromUrl();
    if (!urlToken) {
      setBooting(false);
      return;
    }

    // Remove the token from the address bar so it isn't left in history.
    window.history.replaceState(null, "", window.location.pathname);

    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${urlToken}` },
        });
        const body = await res.json().catch(() => null);
        if (res.ok && body?.user) {
          setToken(urlToken);
          setAccountEmail(body.user.email ?? "");
          setAccountName(body.user.fullName ?? body.user.name ?? "");
          setStep("confirm");
        } else {
          setSigninError("Your session has expired. Please sign in to continue.");
        }
      } catch {
        setSigninError("We couldn't verify your session. Please sign in to continue.");
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  async function onSignin(e: React.FormEvent) {
    e.preventDefault();
    setSigninError(null);

    if (!email.trim() || !password) {
      setSigninError("Please enter your email and password.");
      return;
    }

    setSigningIn(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/signin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const body = await res.json().catch(() => null);

      if (!res.ok || !body?.token) {
        setSigninError(body?.error ?? "Invalid email or password. Please try again.");
        return;
      }

      setToken(body.token);
      setAccountEmail(body.user?.email ?? email.trim());
      setAccountName(body.user?.fullName ?? body.user?.name ?? "");
      setStep("confirm");
    } catch {
      setSigninError("Something went wrong. Please check your connection and try again.");
    } finally {
      setSigningIn(false);
    }
  }

  async function onDelete(e: React.FormEvent) {
    e.preventDefault();
    setConfirmError(null);

    if (!canDelete) {
      setConfirmError("Please type DELETE to confirm.");
      return;
    }
    if (!token) {
      setConfirmError("Your session expired. Please sign in again.");
      setStep("signin");
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: reason || undefined,
          details: details.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setConfirmError(body?.error ?? "We could not delete your account. Please try again.");
        return;
      }

      setToken(null);
      setStep("done");
      notifyNativeDeleted();
    } catch {
      setConfirmError("Something went wrong. Please check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  }

  /* --------------------------- Booting spinner -------------------------- */
  if (booting) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-12 text-center">
        <Loader2 size={26} className="animate-spin text-primary" />
        <p className="text-sm text-muted">Loading your account…</p>
      </div>
    );
  }

  /* ------------------------------ Step: done ---------------------------- */
  if (step === "done") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-10 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 size={30} />
        </span>
        <div className="text-xl font-bold">Your account has been deleted</div>
        <p className="max-w-sm text-sm text-muted">
          Your FeedWink account and all associated data have been permanently removed. We&apos;re
          sorry to see you go, and you&apos;re always welcome back. You can now close this window.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface px-5 font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          Return to homepage
        </Link>
      </div>
    );
  }

  /* ----------------------------- Step: confirm -------------------------- */
  if (step === "confirm") {
    return (
      <form onSubmit={onDelete} noValidate className="grid gap-5 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldAlert size={18} /> This cannot be undone
        </div>

        <div className="rounded-xl border border-border bg-hero p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Signed in as</div>
          <div className="font-bold">{accountName || accountEmail || "your account"}</div>
          {accountName && accountEmail ? (
            <div className="text-sm text-muted">{accountEmail}</div>
          ) : null}
        </div>

        <p className="text-sm text-muted">Deleting your account will permanently and irreversibly remove:</p>

        <div className="rounded-xl border border-border-strong bg-surface-muted p-5">
          <ul className="grid gap-2 text-sm text-muted">
            {deletedItems.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-2">
          <label htmlFor="reason" className="text-sm font-semibold">
            Why are you leaving?{" "}
            <span className="font-normal text-muted">(helps us improve)</span>
          </label>
          <select
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`${inputBase} border-border`}
          >
            {reasons.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {reason ? (
          <div className="grid gap-2">
            <label htmlFor="details" className="text-sm font-semibold">
              Anything else? <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Tell us more…"
              className={`${inputBase} resize-y border-border`}
            />
          </div>
        ) : null}

        <div className="grid gap-2">
          <label htmlFor="confirm" className="text-sm font-semibold">
            Type <span className="font-bold text-foreground">DELETE</span> to confirm
          </label>
          <input
            id="confirm"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            className={`${inputBase} border-border`}
          />
        </div>

        {confirmError ? <p className="text-sm text-red-500">{confirmError}</p> : null}

        <button
          type="submit"
          disabled={!canDelete || deleting}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(226,69,95,0.2)] transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleting ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Deleting…
            </>
          ) : (
            "Permanently delete my account"
          )}
        </button>

        <Link
          href="/"
          className="text-center text-sm font-semibold text-muted transition-colors hover:text-foreground"
        >
          Keep my account
        </Link>
      </form>
    );
  }

  /* ----------------------------- Step: signin --------------------------- */
  return (
    <form onSubmit={onSignin} noValidate className="grid gap-5 rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Lock size={18} /> Confirm it&apos;s you
      </div>

      <p className="text-sm text-muted">
        To permanently delete your account, first confirm it&apos;s you by signing in. This request
        must come from the account owner.
      </p>

      <div className="grid gap-2">
        <label htmlFor="email" className="text-sm font-semibold">
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={`${inputBase} border-border`}
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="password" className="text-sm font-semibold">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          className={`${inputBase} border-border`}
        />
      </div>

      {signinError ? <p className="text-sm text-red-500">{signinError}</p> : null}

      <button
        type="submit"
        disabled={signingIn}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(226,69,95,0.2)] transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
      >
        {signingIn ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Verifying…
          </>
        ) : (
          "Continue"
        )}
      </button>

      <p className="text-center text-xs text-muted">
        Signed up with Google or Apple? Please delete your account from inside the app
        (Profile → Delete account), as this page verifies email &amp; password sign-in.
      </p>
    </form>
  );
}
