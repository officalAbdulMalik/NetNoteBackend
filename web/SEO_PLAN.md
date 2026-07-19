# FeedWink — SEO Implementation Plan

Site: **feedwink.com** · Stack: **Next.js 16 (App Router) + Tailwind v4**
Author to credit everywhere: **Aasim Shah** _(← confirm exact spelling; it lives in one constant)_

---

## 0. Current state (audit)

| Area | Status | Gap |
|---|---|---|
| `metadataBase` | ✅ set in `layout.tsx` | — |
| Base title/description | ✅ present | No title `template`, so child pages don't inherit brand suffix consistently |
| Per-page metadata | ⚠️ partial (`about`, `contact`, `privacy`, `terms`, `delete-account`) | No canonical URLs, no Twitter card, no OG image |
| Open Graph | ⚠️ only on home | No `og:image`, no per-page OG, no Twitter card anywhere |
| Author / creator | ❌ none | The core ask — add **Aasim Shah** as author |
| Structured data (JSON-LD) | ❌ none | No Organization / WebSite / SoftwareApplication / Person / FAQ |
| `sitemap.xml` | ❌ none | — |
| `robots.txt` | ❌ none | — |
| OG image asset | ❌ none (only `logo.jpeg`) | Need 1200×630 share image |
| New content pages | ❌ | Features, Pricing, FAQ, Blog |

---

## 1. Foundation — one source of truth

Create **`src/lib/site.ts`** so name, author, and URLs are defined once and reused by every page, the sitemap, and all JSON-LD. Changing your name = editing one line.

```ts
// src/lib/site.ts
export const SITE = {
  name: "FeedWink",
  url: "https://feedwink.com",
  // The person credited as author/creator across the whole site:
  author: {
    name: "Aasim Shah",            // ← confirm exact spelling
    url: "https://feedwink.com/about",
  },
  publisher: "FeedWink",
  twitter: "@feedwink",              // ← set real handle or remove
  ogImage: "/og/feedwink-og.png",    // 1200×630, created in step 5
  description:
    "FeedWink is the gentle companion for new parents. Log feeds and sleep, track milestones and vaccines, get AI health insights, and share everything with caregivers.",
} as const;
```

---

## 2. Root metadata upgrade — `src/app/layout.tsx`

Replace the current `metadata` export with a fuller one that adds a **title template**, **author/creator**, **Twitter card**, **OG image**, **canonical**, and **robots** directives.

```ts
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "FeedWink: track feeds, milestones & health in one calm place",
    template: "%s · FeedWink",              // child pages set only their own title
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.author.name, url: SITE.author.url }],
  creator: SITE.author.name,                // ← your name in <meta name="creator">
  publisher: SITE.publisher,
  alternates: { canonical: "/" },           // each page overrides with its own path
  keywords: [
    "baby tracker", "feeding tracker", "newborn app", "baby milestones",
    "vaccine tracker", "baby sleep tracker", "parenting app",
  ],
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: { icon: "/logo.jpeg" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    url: SITE.url,
    title: "FeedWink: your baby's everyday care companion",
    description: SITE.description,
    images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: "FeedWink" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "FeedWink",
    description: SITE.description,
    images: [SITE.ogImage],
    creator: SITE.twitter,
  },
};
```

> **Note (Next 16):** per `AGENTS.md`, verify the Metadata API shape against
> `node_modules/next/dist/docs/` before writing — the fields above are App Router
> Metadata API, but confirm `robots`/`alternates` typing in this version.

---

## 3. Per-page metadata — every route sets its own

Each page keeps a short `title` (template adds `· FeedWink`) + description + **its own canonical** + optionally a page-specific OG image. Pattern to apply to `about`, `contact`, `privacy`, `terms`, `delete-account`, and all new pages:

```ts
export const metadata: Metadata = {
  title: "About",
  description: "Why we built FeedWink: a calmer, kinder way to care for little ones.",
  alternates: { canonical: "/about" },
  openGraph: { url: "/about", title: "About · FeedWink", description: "…" },
};
```

Result: `<title>About · FeedWink</title>`, correct canonical, per-page share preview.

---

## 4. Structured data (JSON-LD) — where the author name does real SEO work

Add a small `src/components/json-ld.tsx` helper that renders `<script type="application/ld+json">`. Inject:

- **`Organization` + `WebSite`** in `layout.tsx` (site-wide) — includes `founder`/`author` = **Aasim Shah**.
- **`SoftwareApplication`** on the homepage (app category, price, rating slot).
- **`Person`** for Aasim Shah (on `/about`, linked as `author`/`founder`).
- **`FAQPage`** on `/faq` (and the homepage FAQ section) → eligible for FAQ rich results.
- **`BreadcrumbList`** on nested pages.
- **`BlogPosting`** on each blog post, with `author: { @type: Person, name: "Aasim Shah" }`.

```jsonc
// WebSite + Organization (site-wide)
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "FeedWink",
  "url": "https://feedwink.com",
  "logo": "https://feedwink.com/logo.jpeg",
  "founder": { "@type": "Person", "name": "Aasim Shah" }
}
```

This is the correct, Google-sanctioned way to attribute a site/app to **your name** — far stronger than stuffing it into visible titles.

---

## 5. Share image (OG/Twitter)

Two options:
1. **Static** — design a 1200×630 PNG, save as `public/og/feedwink-og.png` (referenced in step 1). Simplest, ship first.
2. **Dynamic** — add `src/app/opengraph-image.tsx` using `ImageResponse` for auto-generated branded cards (and per-page variants for blog posts later).

Start with static; add dynamic for `/blog/[slug]` in phase 2.

---

## 6. `sitemap.xml` + `robots.txt` (native Next 16 file conventions)

**`src/app/sitemap.ts`** — generates `/sitemap.xml`, includes static routes now and maps blog posts once the blog exists:

```ts
import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/about", "/features", "/pricing", "/faq",
                  "/blog", "/contact", "/privacy", "/terms", "/delete-account"];
  return routes.map((path) => ({
    url: `${SITE.url}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/blog" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
  // + spread mapped blog posts: ...posts.map(p => ({ url: `${SITE.url}/blog/${p.slug}`, ... }))
}
```

**`src/app/robots.ts`** — generates `/robots.txt` and points at the sitemap:

```ts
import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
```

---

## 7. New pages (SEO landing pages)

Each is a real App Router route with full metadata (step 3) + relevant JSON-LD (step 4).

| Route | Purpose | SEO target | Schema |
|---|---|---|---|
| `src/app/features/page.tsx` | Expand homepage feature sections into a deep page | "baby feeding tracker", "milestone tracker app" | `SoftwareApplication` / `ItemList` |
| `src/app/pricing/page.tsx` | Plans (even if free tier) | "free baby tracker", "baby app pricing" | `Offer` / `Product` |
| `src/app/faq/page.tsx` | Standalone FAQ (reuse `sections/faq.tsx` content) | long-tail questions | **`FAQPage`** (rich results) |
| `src/app/blog/page.tsx` | Blog index | topical authority hub | `Blog` / `ItemList` |
| `src/app/blog/[slug]/page.tsx` | Individual posts | long-tail parenting queries | **`BlogPosting`** w/ `author: Aasim Shah` |

**Blog content source:** start with local MDX or a typed `posts.ts` array (no CMS dependency). Each post exports `generateMetadata` (title, description, canonical, OG image, `authors: [Aasim Shah]`) and `generateStaticParams` for the slugs. Wire post slugs into `sitemap.ts`.

Add nav links to the new pages in `components/header.tsx` and `sections/footer.tsx` (internal linking = SEO + crawlability).

---

## 8. Technical SEO checklist

- [x] `lang="en"` on `<html>` — already present ✅
- [ ] Canonical URL on every page (step 3)
- [ ] One `<h1>` per page; logical `h2/h3` order
- [ ] Descriptive `alt` on all images (`phone-mockup`, logo, OG)
- [ ] `next/image` for raster assets (currently `logo.jpeg` served raw)
- [ ] Meaningful internal links between new pages
- [ ] `themeColor` already set ✅; add `manifest.webmanifest` for PWA/mobile signals
- [ ] Verify Core Web Vitals (fonts already `display: swap` ✅)

---

## 9. Verify & submit (post-deploy)

1. Deploy to Vercel (`feedwink.com`).
2. Google **Search Console**: verify domain, submit `https://feedwink.com/sitemap.xml`.
3. Bing Webmaster Tools: same.
4. Validate JSON-LD in Google **Rich Results Test** (check Organization, FAQ, BlogPosting).
5. Check share cards with the OpenGraph/Twitter card validators.

---

## 10. Suggested rollout order

**Phase 1 — foundation (no new pages):**
`site.ts` → layout metadata + template → per-page canonical/OG on the 5 existing pages → `sitemap.ts` + `robots.ts` → static OG image → site-wide Organization/WebSite/Person JSON-LD (**your name lands here**).

**Phase 2 — content pages:**
`/features`, `/pricing`, `/faq` (+ FAQPage schema) → nav/footer links → add to sitemap.

**Phase 3 — blog engine:**
`/blog` + `/blog/[slug]` (MDX/local) → BlogPosting schema with author = **Aasim Shah** → dynamic OG images → sitemap post mapping.

---

### Where your name appears when done
`<meta name="author">` · `<meta name="creator">` · `authors` in Metadata API · Organization `founder` · Person schema on `/about` · every `BlogPosting.author` · OG article author. Brand titles stay **FeedWink** (correct for SEO); **Aasim Shah** is attributed as the creator throughout the structured data and meta tags.
