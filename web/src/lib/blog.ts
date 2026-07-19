import { SITE } from "@/lib/site";

/** A single long-form paragraph or a subheading within a post body. */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

export type Post = {
  slug: string;
  title: string;
  description: string;
  /** ISO date, e.g. "2026-06-12". */
  date: string;
  /** Reading time in minutes. */
  readingTime: number;
  tag: string;
  body: Block[];
};

/**
 * Blog content lives here as typed data — no CMS dependency.
 * Add a new object to publish a post; it is picked up by the index,
 * the [slug] route, generateStaticParams, the sitemap and JSON-LD automatically.
 */
export const posts: Post[] = [
  {
    slug: "newborn-feeding-schedule-guide",
    title: "A calm guide to newborn feeding schedules in the first 3 months",
    description:
      "How often should a newborn feed, how to read hunger cues, and why a gentle routine beats a rigid clock. A practical, no-guilt guide for tired parents.",
    date: "2026-06-24",
    readingTime: 6,
    tag: "Feeding",
    body: [
      {
        type: "p",
        text: "In the early weeks, feeding can feel like the only thing you do — and the hardest to keep track of. Most newborns feed 8 to 12 times in 24 hours, roughly every two to three hours, but the clock matters far less than your baby's cues.",
      },
      { type: "h2", text: "Watch the baby, not the clock" },
      {
        type: "p",
        text: "Rooting, hands to mouth, lip-smacking and stirring are early hunger cues. Crying is a late one. Feeding on cue in the first months supports supply if you're nursing and helps your baby self-regulate.",
      },
      { type: "h2", text: "What a gentle rhythm looks like" },
      {
        type: "ul",
        items: [
          "Offer a feed when you see early cues, day or night.",
          "Expect cluster feeding in the evenings — it's normal, not a supply problem.",
          "Track wet and dirty nappies as your best sign of enough intake.",
          "Log feeds so whoever is on shift knows when the last one was.",
        ],
      },
      {
        type: "p",
        text: "FeedWink keeps that shared log in one calm place, so the answer to \"did she already eat?\" is always a glance away — no groggy 3am texts required.",
      },
    ],
  },
  {
    slug: "tracking-baby-milestones-without-anxiety",
    title: "Tracking baby milestones without the anxiety",
    description:
      "Milestones are ranges, not deadlines. How to celebrate progress, spot what matters, and know when to check in with your doctor — calmly.",
    date: "2026-06-10",
    readingTime: 5,
    tag: "Milestones",
    body: [
      {
        type: "p",
        text: "Every developmental chart comes with an invisible asterisk: these are averages. Healthy babies reach the same milestones across a wide window, and comparison is the fastest route to unnecessary worry.",
      },
      { type: "h2", text: "Ranges, not deadlines" },
      {
        type: "p",
        text: "First smiles, rolling, sitting and first words all arrive across a span of weeks or months. A baby at the later end of a normal range is usually just fine.",
      },
      { type: "h2", text: "What's worth a conversation" },
      {
        type: "ul",
        items: [
          "Loss of skills your baby previously had.",
          "No response to sound or to your face over time.",
          "A consistent, large gap across several milestone areas.",
        ],
      },
      {
        type: "p",
        text: "Logging milestones as they happen gives you a real record to share with your pediatrician — reassuring context instead of a fuzzy memory.",
      },
    ],
  },
  {
    slug: "keeping-vaccine-records-organised",
    title: "Keeping your baby's vaccine records organised (and stress-free)",
    description:
      "A simple system for tracking your child's immunisation schedule, upcoming doses and shared records across caregivers.",
    date: "2026-05-28",
    readingTime: 4,
    tag: "Health",
    body: [
      {
        type: "p",
        text: "Vaccine schedules are one of the few genuinely time-sensitive parts of early childhood. Missing the window isn't dangerous on its own, but staying on track is far easier than catching up.",
      },
      { type: "h2", text: "One record, everyone can see" },
      {
        type: "p",
        text: "Paper cards get lost and photos get buried in a camera roll. A single shared record means both parents — and grandparents on babysitting duty — know what's done and what's next.",
      },
      { type: "h2", text: "Set the reminder before you need it" },
      {
        type: "ul",
        items: [
          "Record each dose with the date it was given.",
          "Note the next due window as soon as you leave the clinic.",
          "Keep your provider's guidance as the source of truth for timing.",
        ],
      },
      {
        type: "p",
        text: "FeedWink keeps the immunisation timeline beside everything else you track, so nothing important slips through a sleepless week.",
      },
    ],
  },
];

export const getAllPosts = () =>
  [...posts].sort((a, b) => +new Date(b.date) - +new Date(a.date));

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);

export const postUrl = (slug: string) => `${SITE.url}/blog/${slug}`;
