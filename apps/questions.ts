export interface Question {
  id: string;
  year: number;
  number: number;
  subject: string;
  topic: string;
  tags?: string[];
  language?: "fa" | "en";
  passageId?: string;
  passage?: string;
  code?: string;
  figure?: { src: string; alt: string };
  text: string;
  options: string[];
  answer: {
    status: "preliminary" | "final";
    correct: number[];
    scoring?: "removed" | "positive-only";
  };
}
export interface Results {
  items: Question[];
  subjects: string[];
  numbers: number[];
  facets: { subject: string; topic: string; year: number }[];
  total: number;
}
