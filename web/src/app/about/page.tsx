import type { Metadata } from "next";
import { Heart, Leaf, Lock, Sparkles, type LucideIcon } from "lucide-react";
import { Button, Container, Heading, Lead, Section } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "About · FeedWink",
  description:
    "Why we built FeedWink: a calmer, kinder way for families to care for their little ones.",
};

type Value = { icon: LucideIcon; title: string; desc: string };

const values: Value[] = [
  {
    icon: Heart,
    title: "Parents first",
    desc: "Every decision starts with a tired parent at 3am. If it doesn't make their night easier, we rethink it.",
  },
  {
    icon: Lock,
    title: "Privacy by default",
    desc: "Your family's data is never sold. We collect the minimum and keep you in control, always.",
  },
  {
    icon: Leaf,
    title: "Calm, not noisy",
    desc: "No guilt, no overwhelm. Gentle nudges and clear insight instead of endless charts and alerts.",
  },
  {
    icon: Sparkles,
    title: "Genuinely helpful AI",
    desc: "Insight that reassures and knows its limits, pointing you to a doctor when it matters.",
  },
];

const stats = [
  { num: "2026", label: "Launched" },
  { num: "5-in-1", label: "Feeds, sleep, growth, vaccines & AI" },
  { num: "Free", label: "Core tracking" },
  { num: "Private", label: "Encrypted & never sold" },
];

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="Our story"
      title={
        <>
          A calmer, kinder way to <span className="text-brand-gradient">care</span>
        </>
      }
      lead="FeedWink began with two sleep-deprived parents, a scribbled notebook, and a simple wish: to spend less time worrying and more time with their baby."
    >
      {/* Mission */}
      <Section>
        <Container className="max-w-3xl">
          <Reveal>
            <div className="grid gap-4 text-lg leading-relaxed text-muted [&_strong]:font-semibold [&_strong]:text-foreground">
              <p>
                When our first child arrived, we tracked feeds on sticky notes and traded groggy
                &ldquo;did you feed her?&rdquo; texts at dawn. The apps we tried were either cold and
                clinical or cluttered and stressful. None of them felt like they were <strong>on our
                side</strong>.
              </p>
              <p>
                So we built the thing we wished we had: one gentle place for feeds, sleep,
                milestones, vaccines and health, shared with everyone who helps care for your child.
                FeedWink is here to help families <strong>spend less time worrying</strong> and more
                time with their little ones.
              </p>
            </div>
          </Reveal>
        </Container>
      </Section>

      {/* Stats */}
      <section className="border-y border-border bg-surface-muted">
        <Container>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 py-12 text-center sm:grid-cols-4 sm:gap-6">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="text-[clamp(1.8rem,3vw,2.6rem)] font-extrabold tracking-tight">
                  {s.num}
                </div>
                <div className="text-sm text-muted">{s.label}</div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Values */}
      <Section>
        <Container>
          <Reveal>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <Heading level={2}>What we believe</Heading>
              <Lead className="mt-3">The principles behind every feature we ship.</Lead>
            </div>
          </Reveal>
          <div className="grid gap-6 sm:grid-cols-2">
            {values.map((v, i) => (
              <Reveal as="article" key={v.title} delay={i * 60}>
                <div className="flex h-full gap-4 rounded-2xl border border-border bg-surface p-6">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary">
                    <v.icon size={24} strokeWidth={1.8} />
                  </span>
                  <div>
                    <Heading level={4} className="mb-2">
                      {v.title}
                    </Heading>
                    <p className="text-sm text-muted">{v.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* CTA */}
      <section className="pb-16">
        <Container>
          <Reveal>
            <div className="relative overflow-hidden rounded-[26px] bg-brand-gradient px-5 py-12 text-center text-white sm:px-8 sm:py-16">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_120%_at_100%_0%,rgba(255,255,255,0.22),transparent_60%)]" />
              <div className="relative mx-auto max-w-2xl">
                <Heading level={2} className="text-white">
                  Come build calmer days with us
                </Heading>
                <Lead className="mt-3 text-white/90">
                  Join the families making baby care a little lighter, one gentle log at a time.
                </Lead>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button href="/#download" size="lg" variant="onBrand">
                    Get the app
                  </Button>
                  <Button href="/contact" size="lg" variant="outlineBrand">
                    Say hello
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </PageShell>
  );
}
