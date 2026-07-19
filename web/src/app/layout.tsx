import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SITE, abs } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "FeedWink: track feeds, milestones & health in one calm place",
    template: "%s · FeedWink",
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.author.name, url: SITE.author.url }],
  creator: SITE.author.name,
  publisher: SITE.name,
  alternates: { canonical: "/" },
  keywords: [
    "baby tracker",
    "feeding tracker",
    "newborn app",
    "baby milestones",
    "vaccine tracker",
    "baby sleep tracker",
    "parenting app",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon: SITE.ogImage,
    shortcut: SITE.ogImage,
    apple: SITE.ogImage,
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    url: SITE.url,
    title: "FeedWink: your baby's everyday care companion",
    description:
      "Feeds, sleep, milestones, vaccines and AI health insights. Beautifully simple, shared with the whole family.",
    images: [{ url: SITE.ogImage, width: 1254, height: 1254, alt: "FeedWink" }],
  },
  twitter: {
    // Square logo → summary card (large card expects a 1.91:1 landscape image).
    card: "summary",
    title: "FeedWink: your baby's everyday care companion",
    description: SITE.description,
    images: [SITE.ogImage],
  },
};

// Site-wide structured data. Attributes the site to its author in metadata only.
const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: abs("/logo.jpeg"),
  email: SITE.author.email,
  founder: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE.name,
  url: SITE.url,
  author: { "@type": "Person", name: SITE.author.name, url: SITE.author.url },
};

export const viewport: Viewport = {
  themeColor: "#ef6277",
};

// Runs before paint to avoid a light/dark flash.
const themeInit = `(function(){try{var t=localStorage.getItem('feedwink-theme');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <JsonLd data={orgJsonLd} />
        <JsonLd data={websiteJsonLd} />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
