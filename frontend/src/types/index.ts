export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatarColor: string;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export type LinkStatus = 'active' | 'paused' | 'disabled';
export type EffectiveLinkStatus = 'active' | 'paused' | 'disabled' | 'expired';

export interface ShortLink {
  id: string;
  userId: string;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  isCustomAlias: boolean;
  title: string;
  status: LinkStatus;
  effectiveStatus: EffectiveLinkStatus;
  expiresAt: string | null;
  hasPassword: boolean;
  clickCount: number;
  uniqueVisitorsCount: number;
  lastClickedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserSession {
  id: string;
  deviceSummary: string;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export type AnalyticsRangePreset = '7d' | '30d' | '90d' | 'custom';

export interface ClickTimePoint {
  date: string;
  clicks: number;
  uniqueVisitors: number;
}

export interface TrafficSourcePoint {
  source: string;
  clicks: number;
  percentage: number;
}

export interface CountryPoint {
  country: string;
  countryCode: string;
  clicks: number;
  uniqueVisitors: number;
}

export interface DevicePoint {
  device: string;
  rawDevice: string;
  clicks: number;
  percentage: number;
}

export interface AnalyticsOverview {
  range: {
    preset: AnalyticsRangePreset;
    startDate: string;
    endDate: string;
  };
  summary: {
    totalClicks: number;
    clicksInRange: number;
    uniqueVisitors: number;
    activeLinks: number;
    totalLinks: number;
    avgClicksPerLink: number;
  };
  clicksOverTime: ClickTimePoint[];
  dailyClicks: ClickTimePoint[];
  trafficSources: TrafficSourcePoint[];
  topCountries: CountryPoint[];
  deviceAnalytics: DevicePoint[];
}

export interface ServiceHealth {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  database: string | null;
  dbConnected: boolean;
  dbLatencyMs: number | null;
  uptimeSeconds: number;
  timestamp: string;
}
