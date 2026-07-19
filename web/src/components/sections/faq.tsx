"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Container, Section, SectionHead } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { cn } from "@/lib/utils";

const faqs = [
  {
    q: "Is FeedWink really free?",
    a: "Yes. Core tracking for feeds, sleep, milestones and caregiver sharing is free forever. Optional Premium adds AI health insights and unlimited history.",
  },
  {
    q: "Is my family's data private?",
    a: "Always. Your data is encrypted in transit and at rest, never sold, and only visible to the caregivers you invite. You can export or delete everything at any time.",
  },
  {
    q: "Does the AI replace my doctor?",
    a: "No, and it never will. Insights are supportive guidance built from your baby's patterns. When something needs attention, FeedWink clearly points you to your pediatrician.",
  },
  {
    q: "Can I track more than one child?",
    a: "Absolutely. Add every child to one account, switch between them instantly, and share each with the right caregivers.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Section id="faq">
      <Container>
        <Reveal>
          <SectionHead eyebrow="FAQ" title="Questions, answered" />
        </Reveal>
        <div className="mx-auto grid max-w-3xl gap-3">
          {faqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={item.q} delay={i * 50}>
                <div className="overflow-hidden rounded-xl border border-border bg-surface">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left text-lg font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    {item.q}
                    <Plus
                      size={20}
                      className={cn(
                        "shrink-0 text-primary transition-transform duration-200",
                        isOpen && "rotate-45",
                      )}
                    />
                  </button>
                  <div
                    className={cn(
                      "grid transition-all duration-300 ease-[var(--ease-standard)]",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-muted">{item.a}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
