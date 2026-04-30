export type Category = "attraction" | "food" | "shopping" | "service";

export type BudgetLevel = "$" | "$$" | "$$$";

export type Interest =
  | "cheap"
  | "discount"
  | "photo"
  | "quiet"
  | "social"
  | "parents"
  | "rainy"
  | "study"
  | "hiking"
  | "local";

export interface Review {
  user: string;
  rating: number;
  text: string;
  dimensions: Array<"value" | "transport" | "service" | "taste" | "view" | "queue">;
}

export interface Place {
  id: string;
  name: string;
  englishName: string;
  category: Category;
  area: string;
  mtr: string;
  walkMinutes: number;
  image: string;
  imageCredit: string;
  description: string;
  whyStudentsLike: string;
  scenes: string[];
  tags: Interest[];
  budget: BudgetLevel;
  avgCost: number;
  rating: number;
  heat: number;
  openingHours: string;
  transport: string;
  discount?: string;
  pitfall?: string;
  reviews: Review[];
}

export interface UserProfile {
  budget: BudgetLevel;
  preferredAreas: string[];
  interests: Interest[];
  pace: "slow" | "normal" | "packed";
}

export interface BuddyPost {
  id: string;
  placeId: string;
  name: string;
  message: string;
  createdAt: string;
}

