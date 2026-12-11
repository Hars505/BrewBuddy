export interface VisualTheme {
  bottleFill: string;
  labelBg: string;
  accent: string;
  capColor: string;
  flavorLabel: string;
  packSublabel: string;
}

export interface ProductBenefit {
  title: string;
  description: string;
}

export interface ServingStep {
  step: string;
  detail: string;
}

export interface ProductFaq {
  q: string;
  a: string;
}

export interface ProductReview {
  author: string;
  city: string;
  rating: number;
  comment: string;
}

export interface ProductData {
  id: string;
  shortTabLabel: string;
  brandLabel: string;
  name: string;
  packSize: string;
  tagline: string;
  priceInr: number;
  mrpInr: number;
  caffeinePerBottleMg: number;
  rating: number;
  reviewCount: number;
  badge: string;
  imageUrl?: string;
  visualTheme: VisualTheme;
  benefits: ProductBenefit[];
  ingredients: string[];
  nutritionNote: string;
  servingSteps: ServingStep[];
  faqs: ProductFaq[];
  reviews: ProductReview[];
}

export interface OfferConfig {
  enabled: boolean;
  code: string;
  bannerText: string;
  subtext: string;
  startDate: string;
  endDate: string;
}

export interface ChatResponse {
  question: string;
  answer: string;
  route: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost_inr: number;
  latency_s: number;
}
