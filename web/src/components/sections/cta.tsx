import { Button, Container, Heading, Lead } from "@/components/ui";
import { Reveal } from "@/components/reveal";

export function Cta() {
  return (
    <section id="download" className="py-16">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-[26px] bg-brand-gradient px-5 py-12 text-center text-white sm:px-8 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_120%_at_100%_0%,rgba(255,255,255,0.22),transparent_60%)]" />
            <div className="relative mx-auto max-w-2xl">
              <Heading level={2} className="text-white">
                Give your little one the calm start they deserve
              </Heading>
              <Lead className="mt-3 text-white/90">
                Track feeds, milestones and health, all in one gentle place, and share it with the
                people who help you care.
              </Lead>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button href="#top" size="md" variant="onBrand">
                  Download for iOS  ( <small> Coming soon</small> ) 
                </Button>
                <Button href="#top" size="lg" variant="outlineBrand">
                  Download for Android
                </Button>
              </div>
              <p className="mt-6 text-sm text-white/85">
                Free to start · No credit card · Cancel anytime
              </p>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
