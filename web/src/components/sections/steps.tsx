import { Container, Heading, Section, SectionHead } from "@/components/ui";
import { Reveal } from "@/components/reveal";

const steps = [
  {
    title: "Create your baby's profile",
    desc: "Add name, birth date and a photo. FeedWink instantly tailors schedules and milestones to their age.",
  },
  {
    title: "Log with a single tap",
    desc: "Feeds, naps, diapers and moments take seconds. Quick actions and reminders keep you on rhythm.",
  },
  {
    title: "Invite your circle",
    desc: "Bring in partners and caregivers so everyone stays in sync, and insights get sharper as your logs grow.",
  },
];

export function Steps() {
  return (
    <Section id="how">
      <Container>
        <Reveal>
          <SectionHead
            eyebrow="How it works"
            title="Set up in minutes, not weekends"
            lead="Three easy steps between you and a calmer routine."
          />
        </Reveal>
        <div className="grid gap-6 lg:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 80}>
              <div className="h-full rounded-2xl border border-border bg-surface p-6">
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-gradient text-lg font-extrabold text-white">
                  {i + 1}
                </span>
                <Heading level={3} className="mb-2">
                  {s.title}
                </Heading>
                <p className="text-sm text-muted">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
