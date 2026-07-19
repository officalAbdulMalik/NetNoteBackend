/**
 * Single source of truth for site identity, SEO and structured data.
 * Change a value here and it propagates to metadata, sitemap and JSON-LD.
 */
export const SITE = {
  name: "FeedWink",
  url: "https://feedwink.com",
  description:
    "FeedWink is the gentle companion for new parents. Log feeds and sleep, track milestones and vaccines, get AI health insights, and share everything with caregivers.",
  // OG/Twitter share image (1200×630 recommended). Falls back to the logo for now.
  ogImage: "/logo.jpeg",
  // Author / creator — surfaced in meta tags and structured data only, not in visible copy.
  author: {
    name: "Aasim Shah",
    url: "https://aasimshah.com",
    email: "contact@aasimshah.com",
  },
} as const;

/** Absolute URL helper for canonicals, OG urls and sitemaps. */
export const abs = (path = "") => `${SITE.url}${path}`;
