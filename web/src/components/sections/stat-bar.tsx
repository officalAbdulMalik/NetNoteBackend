import { Container } from "@/components/ui";

const stats = [
  { num: "5-in-1", label: "Feeds, sleep, growth, vaccines & AI" },
  { num: "Free", label: "Core tracking, forever" },
  { num: "Real-time", label: "Shared with caregivers" },
  { num: "100%", label: "Private & encrypted" },
];

export function StatBar() {
  return (
    <section className="border-y border-border bg-surface-muted">
      <Container>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 py-10 text-center sm:grid-cols-4 sm:gap-6">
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
  );
}
