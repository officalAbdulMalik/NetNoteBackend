import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, Section } from "@/components/ui";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { JsonLd } from "@/components/json-ld";
import { SITE, abs } from "@/lib/site";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Gentle, practical guides on feeding, sleep, milestones and baby health — from the team behind FeedWink.",
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    url: abs("/blog"),
    title: "FeedWink Blog",
    description:
      "Gentle, practical guides on feeding, sleep, milestones and baby health.",
  },
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

export default function BlogIndexPage() {
  const posts = getAllPosts();

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "FeedWink Blog",
    url: abs("/blog"),
    author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      url: abs(`/blog/${p.slug}`),
      datePublished: p.date,
      author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
    })),
  };

  return (
    <PageShell
      eyebrow="FeedWink journal"
      title={
        <>
          Calmer days, <span className="text-brand-gradient">one read</span> at a time
        </>
      }
      lead="Practical, no-guilt guides on feeding, sleep, milestones and baby health."
    >
      <JsonLd data={blogJsonLd} />
      <Section>
        <Container className="max-w-3xl">
          <div className="grid gap-5">
            {posts.map((post, i) => (
              <Reveal as="article" key={post.slug} delay={i * 60}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group block rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring sm:p-7"
                >
                  <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                    <span>{post.tag}</span>
                    <span className="text-muted">·</span>
                    <span className="text-muted">{post.readingTime} min read</span>
                  </div>
                  <h2 className="mt-3 text-xl font-bold tracking-[-0.01em] sm:text-2xl">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">
                    {post.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-sm text-muted">
                    <time dateTime={post.date}>{formatDate(post.date)}</time>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform group-hover:translate-x-0.5">
                      Read <ArrowRight size={16} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>
    </PageShell>
  );
}
