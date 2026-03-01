import type { CategoryPreview } from "@/types/book";

export const categories: CategoryPreview[] = [
  {
    id: "cat-fiction",
    name: "Fiction",
    description: "Character-driven stories, award winners, and page-turners.",
    itemCount: 320,
    tone: "#31795f",
  },
  {
    id: "cat-productivity",
    name: "Productivity",
    description: "Practical systems for focus, habits, and working better daily.",
    itemCount: 180,
    tone: "#2f6784",
  },
  {
    id: "cat-design",
    name: "Design",
    description: "Interface thinking, visual systems, and modern product craft.",
    itemCount: 140,
    tone: "#9a6627",
  },
  {
    id: "cat-lifestyle",
    name: "Lifestyle",
    description: "Food, wellness, travel, and mindful everyday living.",
    itemCount: 145,
    tone: "#8a5841",
  },
  {
    id: "cat-romance",
    name: "Romance",
    description: "Heartfelt stories, warm characters, and emotional journeys.",
    itemCount: 110,
    tone: "#b15d72",
  },
  {
    id: "cat-technology",
    name: "Technology",
    description: "Data, software, and future-focused thinking for modern teams.",
    itemCount: 205,
    tone: "#4f5fb4",
  },
];
