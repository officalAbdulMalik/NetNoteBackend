import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { PageShell, Prose, ProseSection } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy · FeedWink",
  description:
    "How FeedWink collects, uses, and protects your family's data, written in plain language.",
};

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Privacy Policy"
      lead="Your family's data is yours. This explains what we collect, why, and the control you keep, in plain language."
    >
      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <p className="mb-10 text-sm text-muted">Last updated: 3 July 2026</p>

          <Prose>
            <ProseSection title="The short version">
              <p>
                We built FeedWink to help you care for your child, not to profit from your data. We{" "}
                <strong>never sell your information</strong>, we collect only what the app needs to
                work, and you can export or delete everything at any time.
              </p>
            </ProseSection>

            <ProseSection title="Information we collect">
              <p>
                <strong>Account details:</strong> your name and email, so you can sign in and we
                can reach you about your account.
              </p>
              <p>
                <strong>Child &amp; care data:</strong> the profiles, feeds, sleep, growth,
                milestones, vaccines and notes you choose to log.
              </p>
              <p>
                <strong>Usage data:</strong> basic, privacy-respecting analytics (like which
                features are used) to help us improve the app.
              </p>
            </ProseSection>

            <ProseSection title="How we use it">
              <p>
                To provide core tracking, generate the AI health insights you opt into, sync data
                with the caregivers you invite, send reminders you enable, and keep the service
                secure and reliable.
              </p>
            </ProseSection>

            <ProseSection title="Sharing">
              <p>
                Your care data is visible only to you and the caregivers you explicitly invite. We
                use a small number of trusted processors (for hosting and email) bound by strict
                data-protection agreements. We do not share data with advertisers.
              </p>
            </ProseSection>

            <ProseSection title="Your rights &amp; choices">
              <p>
                You can access, correct, export, or permanently delete your data from within the app
                at any time. You can also revoke caregiver access and turn off AI insights whenever
                you like.
              </p>
            </ProseSection>

            <div id="security" className="scroll-mt-24 rounded-2xl border border-border bg-surface-muted p-6">
              <ProseSection title="Security">
                <p>
                  Data is encrypted in transit (TLS) and at rest. Access is restricted on a
                  least-privilege basis, and we follow industry-standard practices to protect your
                  family&apos;s information. No system is perfectly secure, but we treat your data as
                  if it were our own family&apos;s.
                </p>
              </ProseSection>
            </div>

            <ProseSection title="Children's data">
              <p>
                FeedWink is used by parents and caregivers to record information about their own
                children. That data belongs to the account holder and is handled with the extra care
                it deserves. Accounts are intended for adults 18 and over.
              </p>
            </ProseSection>

            <ProseSection title="Contact us">
              <p>
                Questions about privacy? Email <a href="mailto:privacy@feedwink.com">privacy@feedwink.com</a>{" "}
                or reach us through the <a href="/contact">contact page</a>.
              </p>
            </ProseSection>
          </Prose>
        </Container>
      </section>
    </PageShell>
  );
}
