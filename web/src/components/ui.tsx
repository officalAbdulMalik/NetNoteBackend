import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ----------------------------- Layout ----------------------------------- */
export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1200px] px-5 sm:px-6", className)}>
      {children}
    </div>
  );
}

export function Section({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("py-16 sm:py-24", className)}>
      {children}
    </section>
  );
}

/* --------------------------- Typography --------------------------------- */
// Shared type classes. No h1–h5 tags per the design system; semantics are
// preserved with role="heading" + aria-level.
const headingStyles: Record<1 | 2 | 3 | 4, string> = {
  1: "text-[clamp(2.6rem,6vw,4.25rem)] font-extrabold leading-[1.04] tracking-[-0.02em]",
  2: "text-[clamp(1.6rem,3vw,2.25rem)] font-bold leading-tight tracking-[-0.015em]",
  3: "text-xl sm:text-2xl font-bold tracking-[-0.01em]",
  4: "text-lg font-semibold tracking-[-0.01em]",
};

export function Heading({
  level = 2,
  children,
  className,
}: {
  level?: 1 | 2 | 3 | 4;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="heading" aria-level={level} className={cn(headingStyles[level], className)}>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "text-xs font-bold uppercase tracking-[0.14em] text-primary",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-lg leading-relaxed text-muted", className)}>{children}</p>;
}

export function SectionHead({
  eyebrow,
  title,
  lead,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto mb-12 max-w-2xl text-center", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Heading level={2} className="mt-3">
        {title}
      </Heading>
      {lead ? <Lead className="mt-3">{lead}</Lead> : null}
    </div>
  );
}

/* ----------------------------- Button ----------------------------------- */
type ButtonProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "onBrand" | "outlineBrand";
  size?: "md" | "lg";
  className?: string;
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-200 ease-[var(--ease-standard)] active:translate-y-px focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring";

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  md: "min-h-11 px-5 text-base",
  lg: "min-h-13 px-8 text-lg",
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-[0_8px_24px_rgba(226,69,95,0.2)] hover:bg-primary-hover hover:shadow-[0_20px_48px_rgba(226,69,95,0.28)]",
  secondary:
    "bg-surface text-foreground border border-border-strong shadow-sm hover:border-primary hover:text-primary",
  ghost: "bg-transparent text-foreground hover:bg-surface-muted",
  onBrand: "bg-white text-coral-700 hover:shadow-[0_20px_48px_rgba(0,0,0,0.2)]",
  outlineBrand:
    "bg-transparent text-white border border-white/60 hover:border-white hover:bg-white/10",
};

export function Button({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
}: ButtonProps) {
  return (
    <Link href={href} className={cn(base, sizes[size], variants[variant], className)}>
      {children}
    </Link>
  );
}
