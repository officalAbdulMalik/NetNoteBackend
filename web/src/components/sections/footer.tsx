import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui";

function XIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.9 2H22l-7.5 8.6L23 22h-6.8l-5.3-6.9L4.8 22H2l8-9.1L1.5 2h7l4.8 6.3L18.9 2zm-2.4 18h1.9L7.6 4H5.6l10.9 16z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "AI insights", href: "/#insights" },
      { label: "How it works", href: "/#how" },
      { label: "Download", href: "/#download" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Security", href: "/privacy#security" },
      { label: "Delete account", href: "/delete-account" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-muted">
      <Container>
        <div className="grid gap-8 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-3 font-extrabold">
              <Image
                src="/logo.jpeg"
                alt=""
                width={38}
                height={38}
                className="h-9 w-9 rounded-xl object-cover shadow-sm"
              />
              <span className="text-lg">FeedWink</span>
            </Link>
            <p className="mt-3 text-sm text-muted">
              The gentle companion for your baby&apos;s everyday care: feeds, milestones, health
              and family, together.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <div className="mb-4 text-sm font-bold uppercase tracking-[0.08em] text-muted">
                {col.title}
              </div>
              <ul className="grid gap-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm transition-colors hover:text-primary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border py-6 text-sm text-muted">
          <span>© {new Date().getFullYear()} FeedWink. Made with care for growing families.</span>
          <div className="flex gap-2">
            <Link
              href="/"
              aria-label="FeedWink on X"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface transition-colors hover:border-primary hover:text-primary"
            >
              <XIcon />
            </Link>
            <Link
              href="/"
              aria-label="FeedWink on Instagram"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface transition-colors hover:border-primary hover:text-primary"
            >
              <InstagramIcon />
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
