import type { Metadata } from "next";
import { Clock, LifeBuoy, Mail, type LucideIcon } from "lucide-react";
import { Container, Heading, Section } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { PageShell } from "@/components/page-shell";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact · FeedWink",
  description: "Get in touch with the FeedWink team. We usually reply within one business day.",
};

type Info = { icon: LucideIcon; title: string; value: string; href?: string; sub: string };

const info: Info[] = [
  {
    icon: Mail,
    title: "Email us",
    value: "hello@feedwink.com",
    href: "mailto:hello@feedwink.com",
    sub: "For anything and everything.",
  },
  {
    icon: LifeBuoy,
    title: "In-app support",
    value: "Help centre",
    href: "/#faq",
    sub: "Answers to common questions.",
  },
  {
    icon: Clock,
    title: "Response time",
    value: "Within 1 business day",
    sub: "Mon–Fri, 9am–6pm.",
  },
];

export default function ContactPage() {
  return (
    <PageShell
      eyebrow="Contact"
      title="We'd love to hear from you"
      lead="Question, feedback, or just want to say hi? Send us a note and a real person will get back to you."
    >
      <Section>
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
            {/* Info column */}
            <Reveal>
              <div className="grid gap-4">
                {info.map((item) => {
                  const inner = (
                    <div className="flex h-full items-start gap-4 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary">
                        <item.icon size={22} strokeWidth={1.8} />
                      </span>
                      <div>
                        <div className="text-sm text-muted">{item.title}</div>
                        <div className="font-bold">{item.value}</div>
                        <div className="mt-0.5 text-sm text-muted">{item.sub}</div>
                      </div>
                    </div>
                  );
                  return item.href ? (
                    <a key={item.title} href={item.href} className="block focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring rounded-2xl">
                      {inner}
                    </a>
                  ) : (
                    <div key={item.title}>{inner}</div>
                  );
                })}

                <div className="rounded-2xl border border-border bg-hero p-5">
                  <Heading level={4} className="mb-1">
                    Prefer the app?
                  </Heading>
                  <p className="text-sm text-muted">
                    You can reach support right from FeedWink under Settings → Help, with your account
                    details already attached.
                  </p>
                </div>
              </div>
            </Reveal>

            {/* Form column */}
            <Reveal delay={100}>
              <ContactForm />
            </Reveal>
          </div>
        </Container>
      </Section>
    </PageShell>
  );
}
