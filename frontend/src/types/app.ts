export type AnalysisMode = 'claim' | 'url'

export type Verdict =
  | 'likely-verifiable'
  | 'likely-misleading'
  | 'uncertain'
  | 'needs-more-evidence'

export type SourceIconKey =
  | 'pubmed'
  | 'who'
  | 'cdc'
  | 'lancet'
  | 'mayo'
  | 'nejm'

export interface AuthHighlight {
  id: string
  title: string
  description: string
}

export interface AnalysisSource {
  id: string
  name: string
  icon: SourceIconKey
  trustScore: number
  trustLabel: string
  snippet: string
  evidenceType: string
  hrefLabel: string
  detailTitle?: string
  detailBody?: string
  recordUrl?: string
  searchUrl?: string
  linkType?: 'record' | 'search' | 'none'
  externalLabel?: string
}

export interface ExplainabilityToken {
  id: string
  label: string
  weight: 'high' | 'medium' | 'low'
}

export interface AnalysisResult {
  id: string
  query: string
  mode: AnalysisMode
  verdict: Verdict
  confidence: number
  summary: string
  verdictRationale: string
  model: string
  inferenceStatus: string
  evidenceSummary: string
  keyFinding: string
  rawModelConfidence?: number
  calibrationAdjusted?: boolean
  calibrationNote?: string
  lastUpdated: string
  sources: AnalysisSource[]
  explainabilityTokens: ExplainabilityToken[]
  isDemoFallback?: boolean
  fallbackReason?: string
}

export interface AnalysisHistoryItem {
  id: string
  query: string
  mode: AnalysisMode
  verdict: Verdict
  confidence: number
  updatedAt: string
  resultId: string
}

export interface FeedEntry {
  id: string
  claim: string
  verdict: 'verifiable' | 'misleading' | 'neutral-emerging'
  confidence: number
  summary: string
  sourceLabel: string
  category: string
  createdAt?: string
  evidenceSummary?: string
  sourceNotes?: string[]
  isSample?: boolean
}

export interface VerifiedSourceEntry {
  id: string
  name: string
  icon: SourceIconKey
  description: string
  syncStatus: 'active' | 'syncing' | 'delayed'
  trustScore: number
}

export interface ReportRow {
  id: string
  claim: string
  date: string
  verdict: Verdict
  confidence: number
  source?: 'backend' | 'local' | 'sample'
  summary?: string
  evidenceCounts?: Record<string, number>
  timingMs?: Record<string, number>
  sourceDomain?: string | null
  pageTitle?: string | null
}

export interface ReportMetric {
  id: string
  label: string
  value: string
  change: string
}

export interface SettingsSection {
  id: string
  title: string
  description: string
}

export interface AnalysisThreadItem {
  id: string
  kind: 'user' | 'system' | 'assistant'
  title?: string
  body: string
  status?: string
  verdict?: Verdict
  sections?: Array<{
    id: string
    title: string
    body: string
  }>
}

export interface ChatSessionSummary {
  id: string
  title: string
  updatedAt: string
  messageCount: number
  lastMessagePreview?: string | null
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  inputType?: AnalysisMode | null
  analysisResult?: AnalysisResult | null
}
