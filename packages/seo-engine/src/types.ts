/**
 * Core domain types for Fiverr Pro Studio's Universal Multi-Skill SEO Engine.
 */

export type SkillCategoryId =
  | 'web-development'
  | 'seo-marketing'
  | 'graphic-design'
  | 'video-editing'
  | 'writing-translation'
  | 'data-leadgen'
  | 'ai-automation'
  | (string & {});

export type SubNicheAngle =
  | 'service_plus_platform'
  | 'micro_fix'
  | 'bundled_deliverable'
  | 'custom_specialty';

export interface SkillPreset {
  id: SkillCategoryId;
  label: string;
  fiverrCategory: string;
  examplePlatformsOrTools: string[];
  powerWords: string[];
  genericBannedTags: string[];
  subNicheExamples: string[];
}

export interface GigPackageInput {
  tier: 'basic' | 'standard' | 'premium';
  title: string;
  description: string;
  deliveryDays: number;
  priceUsd: number;
  revisions?: number | 'unlimited';
}

export interface GigDraftInput {
  skillCategory: SkillCategoryId;
  subSkillName?: string;
  subNicheAngle?: SubNicheAngle;
  title: string;
  primaryKeyword: string;
  tags: string[];
  description: string;
  packages: GigPackageInput[];
  hasGigVideo: boolean;
  hasPortfolioPdf: boolean;
}

export type CheckSeverity = 'pass' | 'warn' | 'fail';

export interface SeoCheckItem {
  id: string;
  category: 'title' | 'tags' | 'description' | 'packages' | 'media' | 'positioning';
  label: string;
  severity: CheckSeverity;
  pointsEarned: number;
  maxPoints: number;
  message: string;
}

export interface SeoAuditResult {
  score: number;
  maxScore: 100;
  grade: 'A' | 'B' | 'C' | 'D';
  checks: SeoCheckItem[];
  aiClichesDetected: string[];
  bannedToolsDetected: string[];
  keywordDensityPct: number;
}

export interface KeywordEvaluationInput {
  skillCategory: SkillCategoryId;
  mainSubject: string;
  keyword: string;
  totalGigs: number;
  onlineSellersCount?: number;
  page1LowReviewCount: number;
  page1OrdersInQueueCount: number;
  recentOrderVelocity?: 'high' | 'medium' | 'low' | 'unknown';
}

export type CompetitionVerdict =
  | 'sweet_spot'
  | 'moderate_competition'
  | 'low_demand'
  | 'too_competitive'
  | 'policy_risk';

export interface KeywordEvaluationResult {
  keyword: string;
  verdict: CompetitionVerdict;
  winnabilityScore: number; // 0-100
  reasons: string[];
  bannedToolsDetected: string[];
}

export interface CompetitorGigSnapshot {
  title: string;
  gigUrl?: string;
  reviewsCount: number;
  ordersInQueue: number;
  startingPriceUsd: number | null;
  deliveryDays: number | null;
  hasVideo: boolean;
  relatedTags: string[];
}

export interface MarketGapReport {
  keyword: string;
  competitorCount: number;
  medianStartingPriceUsd: number | null;
  avgDeliveryDays: number | null;
  videoAdoptionPct: number;
  lowReviewWinnersCount: number;
  totalOrdersInQueue: number;
  topTags: Array<{ tag: string; frequency: number }>;
  missingTagsFromDraft: string[];
  recommendedPositioning: string;
}

export interface AnalyticsSnapshotInput {
  capturedAt: string;
  impressions: number;
  clicks: number;
  orders: number;
}

export type RotationSignal =
  | 'OK'
  | 'WEAK_THUMBNAIL_OR_TITLE'
  | 'LOW_IMPRESSION_KEYWORD_MISMATCH'
  | 'PIVOT_RECOMMENDED'
  | 'DEAD_GIG_ARCHIVE_AND_REBUILD';

export interface RotationDiagnosis {
  signal: RotationSignal;
  daysSincePublish: number;
  latestImpressions: number;
  latestClicks: number;
  latestCtrPct: number;
  totalOrders: number;
  recommendedAction: string;
}
