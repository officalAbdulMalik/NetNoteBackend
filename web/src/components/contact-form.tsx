"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

type Field = "name" | "email" | "subject" | "message";
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const initial: Values = { name: "", email: "", subject: "general", message: "" };

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!values.email.trim()) {
    errors.email = "Please enter your email.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "That email doesn't look right.";
  }
  if (values.message.trim().length < 10) {
    errors.message = "Please add a little more detail (10+ characters).";
  }
  return errors;
}

const inputBase =
  "w-full rounded-xl border bg-surface px-4 py-3 text-foreground placeholder:text-muted/70 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

export function ContactForm() {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const formRef = useRef<HTMLFormElement>(null);

  function setField(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    // Re-validate live only once a field already has an error.
    if (errors[field]) {
      setErrors(validate({ ...values, [field]: value }));
    }
  }

  function onBlur(field: Field) {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(values));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setTouched({ name: true, email: true, subject: true, message: true });

    if (Object.keys(found).length > 0) {
      const first = formRef.current?.querySelector<HTMLElement>(`[data-field="${Object.keys(found)[0]}"]`);
      first?.focus();
      return;
    }

    setStatus("submitting");
    // Demo submit. Wire this to your API / email service.
    await new Promise((r) => setTimeout(r, 900));
    setStatus("success");
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface p-10 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 size={30} />
        </span>
        <div className="text-xl font-bold">Message sent. Thank you!</div>
        <p className="max-w-sm text-sm text-muted">
          We&apos;ve received your note and will get back to you within one business day at{" "}
          <span className="font-medium text-foreground">{values.email}</span>.
        </p>
        <button
          type="button"
          onClick={() => {
            setValues(initial);
            setErrors({});
            setTouched({});
            setStatus("idle");
          }}
          className="mt-2 inline-flex min-h-11 items-center rounded-full border border-border-strong bg-surface px-5 font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="grid gap-5 rounded-2xl border border-border bg-surface p-6 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldWrap label="Your name" htmlFor="name" error={touched.name ? errors.name : undefined}>
          <input
            id="name"
            data-field="name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(e) => setField("name", e.target.value)}
            onBlur={() => onBlur("name")}
            aria-invalid={touched.name && !!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            placeholder="Amelia's mum"
            className={`${inputBase} ${touched.name && errors.name ? "border-red-400" : "border-border"}`}
          />
        </FieldWrap>

        <FieldWrap label="Email" htmlFor="email" error={touched.email ? errors.email : undefined}>
          <input
            id="email"
            data-field="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => setField("email", e.target.value)}
            onBlur={() => onBlur("email")}
            aria-invalid={touched.email && !!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
            className={`${inputBase} ${touched.email && errors.email ? "border-red-400" : "border-border"}`}
          />
        </FieldWrap>
      </div>

      <FieldWrap label="What's this about?" htmlFor="subject">
        <select
          id="subject"
          data-field="subject"
          value={values.subject}
          onChange={(e) => setField("subject", e.target.value)}
          className={`${inputBase} border-border`}
        >
          <option value="general">General question</option>
          <option value="support">Help with the app</option>
          <option value="billing">Billing &amp; subscriptions</option>
          <option value="privacy">Privacy &amp; data</option>
          <option value="press">Press &amp; partnerships</option>
        </select>
      </FieldWrap>

      <FieldWrap label="Message" htmlFor="message" error={touched.message ? errors.message : undefined}>
        <textarea
          id="message"
          data-field="message"
          rows={5}
          value={values.message}
          onChange={(e) => setField("message", e.target.value)}
          onBlur={() => onBlur("message")}
          aria-invalid={touched.message && !!errors.message}
          aria-describedby={errors.message ? "message-error" : undefined}
          placeholder="Tell us how we can help…"
          className={`${inputBase} resize-y ${touched.message && errors.message ? "border-red-400" : "border-border"}`}
        />
      </FieldWrap>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(226,69,95,0.2)] transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70"
      >
        {status === "submitting" ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Sending…
          </>
        ) : (
          "Send message"
        )}
      </button>
      <p className="text-center text-xs text-muted">
        We&apos;ll only use your details to reply. See our{" "}
        <a href="/privacy" className="font-medium text-primary hover:underline">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}

function FieldWrap({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-sm text-red-500">
          {error}
        </p>
      ) : null}
    </div>
  );
}
