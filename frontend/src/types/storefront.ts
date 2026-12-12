export type RegionCode = "IN" | "AE";

export interface RegionalPrice {
  price: number;
  mrp: number;
  currency: string;
  symbol: string;
  deliveryNote: string;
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
  regionalPricing?: Partial<Record<RegionCode, RegionalPrice>>;
  caffeinePerBottleMg: number;
  rating: number;
  reviewCount: number;
  badge: string;
  ingredients: string[];
  nutritionNote: string;
  faqs: ProductFaq[];
  reviews: ProductReview[];
  imageUrl?: string;
}

export interface OfferConfig {
  enabled: boolean;
  code: string;
  discountPct?: number;
  minOrderInr?: number;
  bannerText: string;
  subtext: string;
  startDate: string;
  endDate: string;
}

export interface JourneyStage {
  id: "roast" | "grind" | "steep" | "filter" | "bottle";
  number: string;
  label: string;
  subtitle: string;
  detail: string;
  imageUrl: string;
  imageSmallUrl: string;
  highlightClock?: string;
}

export interface LandingData {
  heroHeadlineLead: string;
  heroHeadlineAccent: string;
  heroHeadlineTail: string;
  heroSubline: string;
  heroCta: string;
  heroImageUrl: string;
  finalPourImageUrl: string;
  journeyHeadline: string;
  stages: JourneyStage[];
  finalPourSpec: string;
  discoveryHeadline: string;
  packagingHeadlineLead: string;
  packagingHeadlineAccent: string;
  packagingHeadlineTail: string;
  reviewsHeadline: string;
}

export interface ChatResponse {
  question: string;
  region?: RegionCode;
  answer: string;
  route: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost_inr: number;
  latency_s: number;
}
