import type { Metadata } from "next";
import { Container, Section } from "@/components/ui";
import { PageShell } from "@/components/page-shell";
import { DeleteAccountFlow } from "@/components/delete-account-flow";

export const metadata: Metadata = {
  title: "Delete your account · FeedWink",
  description:
    "Permanently delete your FeedWink account and all associated data. This action cannot be undone.",
  robots: { index: false, follow: false },
};

export default function DeleteAccountPage() {
  return (
    <PageShell
      eyebrow="Account deletion"
      title="Delete your account"
      lead="Permanently remove your FeedWink account and everything stored with it. This can't be undone, so please read carefully before you continue."
    >
      <Section className="pt-0! sm:pt-0!">
        <Container>
          <div className="mx-auto max-w-xl">
            <DeleteAccountFlow />
          </div>
        </Container>
      </Section>
    </PageShell>
  );
}
