export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  price: number;
  rating: number;
  badge?: string;
  coverTone: string;
  description?: string;
  pdfUrl?: string;
  details?: {
    format: string;
    pages: number;
    language: string;
    publisher: string;
    publishDate: string;
    isbn: string;
    fileSize: string;
  };
  highlights?: string[];
  chapters?: string[];
  authorBio?: string;
}

export interface CategoryPreview {
  id: string;
  name: string;
  description: string;
  itemCount: number;
  tone: string;
}
