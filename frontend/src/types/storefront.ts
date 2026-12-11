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

export interface HeroStat {
  value: string;
  label: string;
}

export interface ProcessStage {
  id: string;
  label: string;
  caption: string;
  imageUrl: string;
}

export interface LandingData {
  eyebrow: string;
  heroImageUrl: string;
  heroHeadlineLines: string[];
  heroBody: string;
  heroCtaPrefix: string;
  heroStats: HeroStat[];
  processTitle: string;
  processStages: ProcessStage[];
  selectorTitle: string;
}

export interface CartItem {
  product: ProductData;
  quantity: number;
}
