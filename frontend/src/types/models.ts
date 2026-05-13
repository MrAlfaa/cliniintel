export type NavKey =
  | 'dashboard'
  | 'research-feed'
  | 'verified-sources'
  | 'analysis-reports'
  | 'archive'
  | 'settings'

export interface User {
  id: string
  name: string
  email: string
  institution: string
  role: string
  initials: string
}

export interface FeatureHighlight {
  id: string
  title: string
  description: string
}

export interface DashboardStat {
  id: string
  label: string
  value: string
  change?: string
  tone?: 'neutral' | 'success' | 'warning'
}

export interface AnalysisSummary {
  id: string
  title: string
  status: 'misleading' | 'neutral' | 'verifiable' | 'in-progress'
  confidence: number
  sourceCount: number
  updatedAt: string
  summary: string
}

export interface ActivityItem {
  id: string
  title: string
  description: string
  timestamp: string
  status: 'warning' | 'verified' | 'syncing'
}

export interface ResearchSuggestion {
  id: string
  category: string
  title: string
  score: string
}

export interface ResearchFeedItem {
  id: string
  title: string
  topic: string
  source: string
  confidence: number
  verdict: 'verifiable' | 'misleading' | 'neutral'
  priority: 'critical' | 'high' | 'routine'
  summary: string
}

export interface VerifiedSource {
  id: string
  name: string
  category: string
  trustScore: number
  lastSync: string
  status: 'active' | 'syncing'
  notes: string
}

export interface AnalysisReport {
  id: string
  claim: string
  generatedAt: string
  verdict: 'verified' | 'misleading' | 'neutral'
  confidence: number
}

export interface NotificationItem {
  id: string
  title: string
  detail: string
}
