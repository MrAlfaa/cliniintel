import type { FeedEntry, ReportMetric, ReportRow, Verdict } from '../types/app'
import { requestJson } from './http'

type BackendFeedEntry = {
  id: string
  claim: string
  verdict: 'verifiable' | 'misleading' | 'neutral-emerging'
  confidence: number
  summary: string
  source_label: string
  category: string
  created_at?: string | null
  evidence_summary?: string | null
}

type BackendReportRow = {
  id: string
  claim: string
  date: string
  verdict: Verdict
  confidence: number
}

type BackendReportMetric = {
  id: string
  label: string
  value: string
  change: string
}

type BackendReportList = {
  metrics: BackendReportMetric[]
  rows: BackendReportRow[]
}

type BackendReportDetail = BackendReportRow & {
  source_domain?: string | null
  page_title?: string | null
  evidence_counts?: Record<string, number>
  timing_ms?: Record<string, number>
  summary?: string | null
}

export async function getResearchFeedFromBackend(): Promise<FeedEntry[]> {
  const payload = await requestJson<BackendFeedEntry[]>('/api/feed')

  return payload.map((entry) => ({
    id: entry.id,
    claim: entry.claim,
    verdict: entry.verdict,
    confidence: entry.confidence,
    summary: entry.summary,
    sourceLabel: entry.source_label,
    category: entry.category,
    createdAt: entry.created_at ?? undefined,
    evidenceSummary: entry.evidence_summary ?? undefined,
    sourceNotes: [entry.source_label],
    isSample: false,
  }))
}

export async function getReportsFromBackend(): Promise<{ metrics: ReportMetric[]; rows: ReportRow[] }> {
  const payload = await requestJson<BackendReportList>('/api/reports')

  return {
    metrics: payload.metrics,
    rows: payload.rows.map((row) => ({ ...row, source: 'backend' })),
  }
}

export async function getReportDetailFromBackend(id: string): Promise<ReportRow> {
  const detail = await requestJson<BackendReportDetail>(`/api/reports/${encodeURIComponent(id)}`)

  return {
    id: detail.id,
    claim: detail.claim,
    date: detail.date,
    verdict: detail.verdict,
    confidence: detail.confidence,
    source: 'backend',
    summary: detail.summary ?? undefined,
    evidenceCounts: detail.evidence_counts,
    timingMs: detail.timing_ms,
    sourceDomain: detail.source_domain,
    pageTitle: detail.page_title,
  }
}

export function exportReportText(report: ReportRow) {
  return [
    'ClinicalIntel report',
    '',
    `Report ID: ${report.id}`,
    `Claim: ${report.claim}`,
    `Date: ${report.date}`,
    `Verdict: ${report.verdict}`,
    `Confidence: ${report.confidence}%`,
    report.sourceDomain ? `Source domain: ${report.sourceDomain}` : undefined,
    report.pageTitle ? `Page title: ${report.pageTitle}` : undefined,
    '',
    'Summary',
    report.summary ?? 'Only summary metadata is available for this report.',
    '',
    'Evidence counts',
    JSON.stringify(report.evidenceCounts ?? {}, null, 2),
    '',
    'Timing',
    JSON.stringify(report.timingMs ?? {}, null, 2),
  ]
    .filter(Boolean)
    .join('\n')
}
