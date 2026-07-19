import { ArrowRight } from "lucide-react";
import { Button, Container, Heading, Lead } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { PhoneMockup } from "@/components/phone-mockup";

export function Hero() {
  return (
    <section className="relative -mt-[4.75rem] overflow-hidden bg-hero pt-[4.75rem] sm:-mt-20 sm:pt-20">
      {/* Ambient blobs */}
      <div className="pointer-events-none absolute -left-16 -top-20 h-80 w-80 rounded-full bg-coral-200 opacity-50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-10 h-72 w-72 rounded-full bg-coral-100 opacity-50 blur-3xl" />

      <Container>
        <div className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
            <Reveal>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-2 text-sm font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Made for new parents
              </div>
            </Reveal>
            <Reveal delay={60}>
              <Heading level={1}>
                Every feed, nap &amp;{" "}
                <span className="text-brand-gradient">tiny milestone</span>, gently tracked.
              </Heading>
            </Reveal>
            <Reveal delay={120}>
              <Lead className="mx-auto mt-5 max-w-lg lg:mx-0">
                FeedWink brings feeding, sleep, growth, vaccines and AI health insights into one
                calm, caring place, and keeps the whole family in sync.
              </Lead>
            </Reveal>
            <Reveal delay={180}>
              <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Button href="#download" size="lg">
                  Start for free
                </Button>
                <Button href="#how" size="lg" variant="secondary">
                  See how it works <ArrowRight size={18} />
                </Button>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
                <div className="flex" aria-hidden>
                  {["A", "M", "J", "S"].map((c, i) => (
                    <span
                      key={c}
                      style={{ marginLeft: i === 0 ? 0 : -10 }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-background bg-brand-gradient text-sm font-bold text-white"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="font-semibold">Built for calmer newborn days</div>
                  <div className="text-sm text-muted">Free to start. Private and encrypted.</div>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <PhoneMockup />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
