import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { PageShell, Prose, ProseSection } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Terms of Service · FeedWink",
  description: "The terms that govern your use of FeedWink.",
};

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Terms of Service"
      lead="The agreement between you and FeedWink. We've kept it clear and fair."
    >
      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <p className="mb-10 text-sm text-muted">Last updated: 3 July 2026</p>

          <Prose>
            <ProseSection title="1. Acceptance">
              <p>
                By creating an account or using FeedWink, you agree to these terms. If you don&apos;t
                agree, please don&apos;t use the service.
              </p>
            </ProseSection>

            <ProseSection title="2. Your account">
              <p>
                You&apos;re responsible for keeping your login secure and for activity under your
                account. You must be at least 18 to create an account. Keep your details accurate and
                up to date.
              </p>
            </ProseSection>

            <ProseSection title="3. Not medical advice">
              <p>
                FeedWink helps you track and understand your child&apos;s routine, and its AI insights
                are <strong>supportive guidance only</strong>. They are not a medical diagnosis and do
                not replace professional care. Always consult a qualified healthcare provider for
                medical decisions, and seek emergency care when needed.
              </p>
            </ProseSection>

            <ProseSection title="4. Acceptable use">
              <p>
                Don&apos;t misuse the service. No attempts to break security, disrupt others,
                reverse-engineer the app, or use it for anything unlawful. You keep ownership of the
                content you add; you grant us the limited permission needed to operate the service for
                you.
              </p>
            </ProseSection>

            <ProseSection title="5. Subscriptions &amp; billing">
              <p>
                Core features are free. Optional Premium is billed through your app store on a
                recurring basis until cancelled. You can cancel anytime; access continues until the end
                of the paid period. Store refund policies apply.
              </p>
            </ProseSection>

            <ProseSection title="6. Availability">
              <p>
                We work hard to keep FeedWink available and reliable, but we can&apos;t promise it will
                be uninterrupted or error-free. We may update, improve, or occasionally pause features
                to maintain the service.
              </p>
            </ProseSection>

            <ProseSection title="7. Limitation of liability">
              <p>
                To the fullest extent permitted by law, FeedWink is provided &ldquo;as is,&rdquo; and we
                are not liable for indirect or consequential damages arising from your use of the
                service. Nothing here limits liability that cannot be limited by law.
              </p>
            </ProseSection>

            <ProseSection title="8. Termination">
              <p>
                You can stop using FeedWink and delete your account at any time. We may suspend accounts
                that violate these terms. On deletion, your data is removed in line with our{" "}
                <a href="/privacy">Privacy Policy</a>.
              </p>
            </ProseSection>

            <ProseSection title="9. Changes to these terms">
              <p>
                We may update these terms as the product evolves. If changes are material, we&apos;ll
                let you know in the app or by email before they take effect.
              </p>
            </ProseSection>

            <ProseSection title="10. Contact">
              <p>
                Questions about these terms? Email <a href="mailto:legal@feedwink.com">legal@feedwink.com</a>{" "}
                or visit our <a href="/contact">contact page</a>.
              </p>
            </ProseSection>
          </Prose>
        </Container>
      </section>
    </PageShell>
  );
}
