export type RegionCode = "IN" | "AE";

export interface VisualTheme {
  bottleFill: string;
  labelBg: string;
  accent: string;
  capColor: string;
  flavorLabel: string;
  packSublabel: string;
}

export interface RegionalPrice {
  price: number;
  mrp: number;
  currency: string;
  symbol: string;
  deliveryNote: string;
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
  regionalPricing?: Partial<Record<RegionCode, RegionalPrice>>;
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
  discountPct?: number;
  minOrderInr?: number;
  bannerText: string;
  subtext: string;
  startDate: string;
  endDate: string;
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

export interface ProcessStage {
  id: string;
  step: string;
  title: string;
  detail: string;
  imageUrl: string;
}

export interface LandingData {
  heroHeadlineLines: string[];
  heroBody: string;
  heroCta: string;
  heroImageUrl: string;
  manifestoNumber: string;
  manifestoHeadline: string;
  manifestoBody: string;
  processHeadline: string;
  processStages: ProcessStage[];
  menuHeadline: string;
  reviewsHeadline: string;
  purchaseHeadline: string;
}
