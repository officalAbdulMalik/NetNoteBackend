import {
  Baby,
  CalendarCheck,
  MilkOff,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Container, Heading, Section, SectionHead } from "@/components/ui";
import { Reveal } from "@/components/reveal";

type Feature = { icon: LucideIcon; title: string; desc: string };

const features: Feature[] = [
  {
    icon: MilkOff,
    title: "Feeding & sleep logs",
    desc: "Track breast, bottle and solids plus naps in a tap. See patterns and get gentle next-feed reminders.",
  },
  {
    icon: Baby,
    title: "Milestones & growth",
    desc: "Celebrate first smiles, crawls and words. Plot weight, height and head circumference on clear charts.",
  },
  {
    icon: CalendarCheck,
    title: "Vaccines & appointments",
    desc: "A smart immunization schedule with reminders, plus everything ready for the next check-up.",
  },
  {
    icon: Sparkles,
    title: "AI health insights",
    desc: "Understand feeding dips, sleep shifts and symptoms with clear, reassuring, parent-friendly guidance.",
  },
  {
    icon: Users,
    title: "Share with caregivers",
    desc: "Invite your partner, grandparents or nanny. Everyone sees the same up-to-date picture, in real time.",
  },
  {
    icon: TrendingUp,
    title: "Weekly digests",
    desc: "A warm Sunday summary of feeds, sleep and wins, so you can see how far your little one has come.",
  },
];

export function Features() {
  return (
    <Section id="features">
      <Container>
        <Reveal>
          <SectionHead
            eyebrow="Everything in one place"
            title="One gentle app for your baby's whole day"
            lead="Stop juggling notebooks and scattered apps. FeedWink keeps care simple, shared, and stress-free."
          />
        </Reveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal as="article" key={f.title} delay={i * 60}>
              <div className="group h-full rounded-2xl border border-border bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-border-strong hover:shadow-[0_20px_48px_rgba(226,69,95,0.16)]">
                <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-surface-muted text-primary">
                  <f.icon size={24} strokeWidth={1.8} />
                </span>
                <Heading level={4} className="mb-2">
                  {f.title}
                </Heading>
                <p className="text-sm text-muted">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
