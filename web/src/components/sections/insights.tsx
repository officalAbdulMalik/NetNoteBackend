import { Check, Lightbulb, Moon, TriangleAlert } from "lucide-react";
import { Container, Eyebrow, Heading, Lead, Section } from "@/components/ui";
import { Reveal } from "@/components/reveal";

const points = [
  {
    title: "Personalized to your baby",
    desc: "Insights based on your own logs, not generic averages.",
  },
  {
    title: "Knows when to escalate",
    desc: "Clear, safe prompts to seek care when something needs attention.",
  },
  {
    title: "Ready for the doctor",
    desc: "Auto-prepared visit summaries so nothing gets forgotten.",
  },
];

const insightRows = [
  {
    icon: Lightbulb,
    title: "Feeds are trending up 👍",
    desc: "Amelia's intake rose 12% this week, right on track for her age.",
  },
  {
    icon: Moon,
    title: "Sleep looks settled",
    desc: "Longer night stretches detected, a lovely sign of a maturing rhythm.",
  },
  {
    icon: TriangleAlert,
    title: "Worth watching",
    desc: "Two shorter feeds in a row. Keep an eye out, and call your doctor if it continues.",
  },
];

export function Insights() {
  return (
    <Section id="insights" className="bg-surface-muted">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <Eyebrow>AI health insights</Eyebrow>
            <Heading level={2} className="mt-3">
              Calm answers, right when you need them
            </Heading>
            <Lead className="mt-4">
              Late-night worry is real. FeedWink reads your baby&apos;s own patterns and offers
              gentle, plain-language guidance, and tells you clearly when it&apos;s time to call
              your doctor.
            </Lead>
            <ul className="mt-6 grid gap-4">
              {points.map((p) => (
                <li key={p.title} className="flex items-start gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <Check size={15} strokeWidth={3} />
                  </span>
                  <div>
                    <b className="font-bold">{p.title}</b>
                    <p className="mt-0.5 text-sm text-muted">{p.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            <div className="grid gap-4 rounded-[26px] border border-border bg-hero p-6 shadow-md sm:p-8">
              {insightRows.map((r) => (
                <div
                  key={r.title}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white">
                    <r.icon size={20} strokeWidth={2} />
                  </span>
                  <div>
                    <div className="font-bold">{r.title}</div>
                    <p className="mt-0.5 text-sm text-muted">{r.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
