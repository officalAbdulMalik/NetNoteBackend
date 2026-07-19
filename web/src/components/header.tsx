"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#insights", label: "AI insights" },
  { href: "/blog", label: "Blog" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-100 pt-3 sm:pt-4">
      <div className="relative mx-auto w-[92%] max-w-[1200px] sm:w-[88%] lg:w-[80%]">
        <nav
          className={cn(
            "flex h-16 items-center justify-between gap-6 rounded-2xl border px-4 backdrop-blur-lg transition-all sm:px-6",
            scrolled
              ? "border-border bg-surface/90 shadow-md"
              : "border-border/60 bg-surface/80 shadow-sm",
          )}
          aria-label="Primary"
        >
          <Link href="/" className="flex items-center gap-3 font-extrabold tracking-tight">
            <Image
              src="/logo.jpeg"
              alt=""
              width={38}
              height={38}
              className="h-9 w-9 rounded-xl object-cover shadow-sm"
              priority
            />
            <span className="text-lg">FeedWink</span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/#download"
              className="hidden min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground shadow-[0_8px_24px_rgba(226,69,95,0.2)] transition-colors hover:bg-primary-hover lg:inline-flex"
            >
              Get the app
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring lg:hidden"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </nav>

        {/* Mobile menu */}
        <div
          className={cn(
            "absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-2xl border border-border bg-surface shadow-lg transition-all duration-200 lg:hidden",
            open
              ? "visible translate-y-0 opacity-100"
              : "invisible -translate-y-3 opacity-0",
          )}
        >
          <div className="grid gap-1 px-4 py-4 sm:px-6">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-lg font-medium text-muted hover:bg-surface-muted hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/#download"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
            >
              Get the app
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
