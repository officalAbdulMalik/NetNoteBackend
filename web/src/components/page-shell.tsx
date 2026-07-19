import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/sections/footer";
import { Container, Eyebrow, Heading, Lead } from "@/components/ui";

export function PageShell({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div id="top">
      <Header />
      <main>
        {/* Page hero */}
        <section className="relative overflow-hidden bg-hero">
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-coral-200 opacity-40 blur-3xl" />
          <Container>
            <div className="relative mx-auto max-w-3xl py-14 text-center sm:py-20">
              <Eyebrow>{eyebrow}</Eyebrow>
              <Heading level={1} className="mt-3 text-[clamp(2.1rem,5vw,3.25rem)]">
                {title}
              </Heading>
              {lead ? <Lead className="mx-auto mt-4 max-w-xl">{lead}</Lead> : null}
            </div>
          </Container>
        </section>

        {children}
      </main>
      <Footer />
    </div>
  );
}

/* Reusable prose block for long-form legal / content sections. */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-8 text-[15px] leading-relaxed text-muted [&_a]:font-medium [&_a]:text-primary [&_a:hover]:underline [&_strong]:font-semibold [&_strong]:text-foreground">
      {children}
    </div>
  );
}

export function ProseSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Heading level={3} className="mb-3 text-foreground">
        {title}
      </Heading>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}
