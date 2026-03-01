import type { Book } from "@/types/book";

export const trendingBooks: Book[] = [
  {
    id: "bk-101",
    title: "The River Between Pines",
    author: "Evelyn Harper",
    category: "Fiction",
    price: 19.99,
    rating: 4.8,
    badge: "Editor Pick",
    coverTone: "linear-gradient(135deg, #1f5e48 0%, #489a78 100%)",
    description:
      "A quiet-town mystery about family ties, second chances, and hidden letters.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 352,
      language: "English",
      publisher: "Hearthside Press",
      publishDate: "Sep 12, 2024",
      isbn: "978-1-955874-21-9",
      fileSize: "6.4 MB",
    },
    highlights: [
      "Dual timeline mystery set in a riverside town.",
      "Character-driven storytelling with rich atmosphere.",
      "Includes book club discussion questions.",
    ],
    chapters: [
      "Prologue: The Letter",
      "Chapter 1: Homecoming",
      "Chapter 2: The Pine Woods",
      "Chapter 3: The Old Boathouse",
      "Chapter 4: What Was Left Behind",
    ],
    authorBio:
      "Evelyn Harper writes literary mysteries about family legacies and small towns. She is a former journalist and an avid hiker.",
  },
  {
    id: "bk-102",
    title: "Atomic Habits for Teams",
    author: "Noah Whitman",
    category: "Productivity",
    price: 24.5,
    rating: 4.7,
    badge: "Best Seller",
    coverTone: "linear-gradient(135deg, #124f6d 0%, #2e8ca8 100%)",
    description:
      "A practical guide to building stronger team habits with simple weekly systems.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 288,
      language: "English",
      publisher: "Northgate Business",
      publishDate: "Jan 8, 2025",
      isbn: "978-1-944312-90-4",
      fileSize: "5.1 MB",
    },
    highlights: [
      "Weekly playbooks for high-performing teams.",
      "Templates for retrospectives and habit check-ins.",
      "Real-world examples from product organizations.",
    ],
    chapters: [
      "Chapter 1: The Habit Loop at Work",
      "Chapter 2: Team Identity",
      "Chapter 3: Rituals That Stick",
      "Chapter 4: Measurement and Momentum",
      "Chapter 5: The 90-Day Reset",
    ],
    authorBio:
      "Noah Whitman is a leadership coach focused on team systems and organizational clarity. He advises growing tech teams on habit design.",
  },
  {
    id: "bk-103",
    title: "Designing Quiet Interfaces",
    author: "Mira Solis",
    category: "Design",
    price: 29,
    rating: 4.9,
    badge: "Top Rated",
    coverTone: "linear-gradient(135deg, #7f4a18 0%, #d28a42 100%)",
    description:
      "Design principles for clear digital products that reduce noise and improve focus.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 240,
      language: "English",
      publisher: "Studio Meridian",
      publishDate: "Nov 3, 2024",
      isbn: "978-1-927441-18-2",
      fileSize: "4.7 MB",
    },
    highlights: [
      "Frameworks for calm, focused UI design.",
      "Before-and-after redesigns from real products.",
      "Accessibility and readability checklists.",
    ],
    chapters: [
      "Chapter 1: The Cost of Noise",
      "Chapter 2: Hierarchy That Breathes",
      "Chapter 3: Motion with Intent",
      "Chapter 4: Color as a Guide",
      "Chapter 5: Shipping Quiet Defaults",
    ],
    authorBio:
      "Mira Solis leads product design teams and writes about clarity in digital experiences. Her work has shaped tools used by millions.",
  },
  {
    id: "bk-104",
    title: "Weekend Baking Journal",
    author: "Jonah Pierce",
    category: "Lifestyle",
    price: 17.75,
    rating: 4.6,
    badge: "Trending",
    coverTone: "linear-gradient(135deg, #6c3f2b 0%, #b5754c 100%)",
    description:
      "A visual baking notebook with tested weekend recipes and planning templates.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 192,
      language: "English",
      publisher: "Oak & Grain",
      publishDate: "Jun 15, 2024",
      isbn: "978-1-809214-33-7",
      fileSize: "7.2 MB",
    },
    highlights: [
      "Step-by-step weekend baking plans.",
      "Room for notes, swaps, and timing.",
      "Includes pantry checklists and schedules.",
    ],
    chapters: [
      "Chapter 1: Saturday Morning Prep",
      "Chapter 2: Quick Loaves",
      "Chapter 3: Slow Ferments",
      "Chapter 4: Sweet Afternoon Bakes",
      "Chapter 5: Sunday Reset",
    ],
    authorBio:
      "Jonah Pierce is a home baker and recipe developer known for approachable weekend projects. He teaches baking workshops across the US.",
  },
];

export const newArrivalBooks: Book[] = [
  {
    id: "bk-105",
    title: "Moonlight on Cedar Street",
    author: "Leah Mercer",
    category: "Romance",
    price: 18.5,
    rating: 4.5,
    badge: "Just Added",
    coverTone: "linear-gradient(135deg, #25544f 0%, #59a59f 100%)",
    description:
      "A feel-good romance set in a coastal neighborhood full of old memories.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 320,
      language: "English",
      publisher: "Seabrook Stories",
      publishDate: "Feb 4, 2025",
      isbn: "978-1-667214-08-9",
      fileSize: "6.0 MB",
    },
    highlights: [
      "Coastal setting with nostalgic charm.",
      "Slow-burn romance with witty dialogue.",
      "Includes a bonus epilogue chapter.",
    ],
    chapters: [
      "Prologue: The Lighthouse",
      "Chapter 1: Back to Cedar Street",
      "Chapter 2: The Coffee Shop",
      "Chapter 3: Old Photographs",
      "Chapter 4: The Summer Festival",
    ],
    authorBio:
      "Leah Mercer writes cozy romances featuring tight-knit communities and heartfelt reunions. She lives by the coast with her rescue dog.",
  },
  {
    id: "bk-106",
    title: "The Data Story Playbook",
    author: "Andre Cole",
    category: "Technology",
    price: 31.2,
    rating: 4.8,
    badge: "New Release",
    coverTone: "linear-gradient(135deg, #364766 0%, #7586b1 100%)",
    description:
      "Step-by-step methods for turning complex numbers into clear stories.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 264,
      language: "English",
      publisher: "Signal Ridge",
      publishDate: "Oct 21, 2024",
      isbn: "978-1-552091-72-6",
      fileSize: "5.8 MB",
    },
    highlights: [
      "Story frameworks for stakeholders and teams.",
      "Templates for slides, memos, and dashboards.",
      "Practical examples across business domains.",
    ],
    chapters: [
      "Chapter 1: The 3-Beat Data Story",
      "Chapter 2: Audience-First Framing",
      "Chapter 3: Visuals That Explain",
      "Chapter 4: Narrative Metrics",
      "Chapter 5: Executive Summaries",
    ],
    authorBio:
      "Andre Cole helps teams communicate analytics through clear narratives. He has led data storytelling workshops for global companies.",
  },
  {
    id: "bk-107",
    title: "Gardens Through Four Seasons",
    author: "Priya Anand",
    category: "Hobby",
    price: 22.4,
    rating: 4.7,
    badge: "Staff Favorite",
    coverTone: "linear-gradient(135deg, #345037 0%, #77a45a 100%)",
    description:
      "A practical seasonal gardening handbook with simple plans for beginners.",
    pdfUrl: "book-sample.pdf",
    details: {
      format: "PDF",
      pages: 224,
      language: "English",
      publisher: "Verdant House",
      publishDate: "Mar 9, 2024",
      isbn: "978-1-449300-51-3",
      fileSize: "6.9 MB",
    },
    highlights: [
      "Season-by-season planting guides.",
      "Simple layouts for small spaces.",
      "Troubleshooting tips for common issues.",
    ],
    chapters: [
      "Chapter 1: Spring Planning",
      "Chapter 2: Summer Growth",
      "Chapter 3: Autumn Harvest",
      "Chapter 4: Winter Care",
      "Chapter 5: Soil and Tools",
    ],
    authorBio:
      "Priya Anand is a horticulturist specializing in beginner-friendly gardens. She shares seasonal tips through workshops and community gardens.",
  },
];

export const allBooks: Book[] = [...trendingBooks, ...newArrivalBooks];

export function getBookById(bookId: string): Book | undefined {
  return allBooks.find((book) => book.id === bookId);
}
