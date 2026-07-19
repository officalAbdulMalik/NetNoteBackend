import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/sections/footer";
import { Container } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { SITE, abs } from "@/lib/site";
import { getAllPosts, getPost, type Block } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  const url = abs(`/blog/${post.slug}`);
  return {
    title: post.title,
    description: post.description,
    authors: [{ name: SITE.author.name, url: SITE.author.url }],
    creator: SITE.author.name,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      authors: [SITE.author.name],
      images: [{ url: SITE.ogImage, width: 1254, height: 1254, alt: post.title }],
    },
    twitter: {
      card: "summary",
      title: post.title,
      description: post.description,
      images: [SITE.ogImage],
    },
  };
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

function BlockView({ block }: { block: Block }) {
  if (block.type === "h2") {
    return (
      <h2 className="mt-10 text-2xl font-bold tracking-[-0.015em] text-foreground">
        {block.text}
      </h2>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="grid list-disc gap-2 pl-5 marker:text-primary">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p>{block.text}</p>;
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    mainEntityOfPage: abs(`/blog/${post.slug}`),
    image: abs(SITE.ogImage),
    author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      logo: { "@type": "ImageObject", url: abs("/logo.jpeg") },
    },
  };

  return (
    <div id="top">
      <Header />
      <JsonLd data={articleJsonLd} />
      <main>
        <article className="py-14 sm:py-20">
          <Container className="max-w-2xl">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-primary"
            >
              <ArrowLeft size={16} /> All articles
            </Link>

            <div className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.1em] text-primary">
              <span>{post.tag}</span>
              <span className="text-muted">·</span>
              <span className="text-muted">{post.readingTime} min read</span>
            </div>
            <h1 className="mt-3 text-[clamp(2rem,4.5vw,3rem)] font-extrabold leading-[1.06] tracking-[-0.02em]">
              {post.title}
            </h1>
            <time dateTime={post.date} className="mt-4 block text-sm text-muted">
              {formatDate(post.date)}
            </time>

            <div className="mt-8 grid gap-5 text-lg leading-relaxed text-muted">
              {post.body.map((block, i) => (
                <BlockView key={i} block={block} />
              ))}
            </div>
          </Container>
        </article>
      </main>
      <Footer />
    </div>
  );
}
