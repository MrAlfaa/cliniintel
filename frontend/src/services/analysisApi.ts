import type { AnalysisMode, AnalysisResult, AnalysisSource, ExplainabilityToken, Verdict } from '../types/app'
import { ApiError, requestJson } from './http'
import { slugify } from '../utils/app'

export type BackendAnalyzeResponse = {
  request_id: string
  input: {
    input_type: 'text' | 'url'
    raw_text: string | null
    normalized_text: string | null
    url: string | null
    source_domain: string | null
    page_title: string | null
  }
  model: {
    model_name: string
    device: string
    predicted_class_name: 'misinformation' | 'true'
    confidence: number
  }
  verdict: {
    label: 'Likely Verifiable' | 'Likely Misleading' | 'Uncertain' | 'Needs More Evidence'
    confidence_band: 'strong' | 'moderate' | 'uncertain'
    summary: string
    confidence?: number | null
    raw_model_confidence?: number | null
    calibration_adjusted?: boolean
    calibration_note?: string | null
  }
  explainability: {
    method: 'shap' | 'heuristic'
    highlights: Array<{ text: string; weight: number }>
    summary: string
  }
  evidence: {
    query: string
    sources: Array<{
      source_name: string
      title: string
      url: string
      exact_url?: string | null
      search_url?: string | null
      link_type?: 'record' | 'search' | 'none'
      snippet: string
      stance: 'supports' | 'contradicts' | 'neutral' | 'unknown'
      relevance_score: number
    }>
  }
  presentation?: {
    assistant_summary: string
    why_flagged: string
    how_verified: string
    evidence_narrative?: string | null
    rewrite_model?: string | null
    rewrite_fallback_used: boolean
  }
  timing_ms: {
    total: number
  }
  chat_session_id?: string | null
  user_message_id?: string | null
  assistant_message_id?: string | null
}

const providerMeta = {
  PubMed: { icon: 'pubmed', trustScore: 99 },
  WHO: { icon: 'who', trustScore: 98 },
  CDC: { icon: 'cdc', trustScore: 97 },
  'The Lancet': { icon: 'lancet', trustScore: 98 },
  Lancet: { icon: 'lancet', trustScore: 98 },
  'Mayo Clinic': { icon: 'mayo', trustScore: 96 },
  NEJM: { icon: 'nejm', trustScore: 98 },
} as const

export class AnalysisApiError extends Error {
  status?: number
  code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'AnalysisApiError'
    this.status = status
    this.code = code
  }
}

export interface AnalyzeExecution {
  result: AnalysisResult
  chatSessionId?: string | null
  userMessageId?: string | null
  assistantMessageId?: string | null
  raw: BackendAnalyzeResponse
}

function mapVerdict(label: BackendAnalyzeResponse['verdict']['label']): Verdict {
  switch (label) {
    case 'Likely Verifiable':
      return 'likely-verifiable'
    case 'Likely Misleading':
      return 'likely-misleading'
    case 'Uncertain':
      return 'uncertain'
    case 'Needs More Evidence':
      return 'needs-more-evidence'
  }
}

function mapEvidenceType(source: BackendAnalyzeResponse['evidence']['sources'][number]) {
  switch (source.source_name) {
    case 'PubMed':
      return 'Peer-reviewed record'
    case 'WHO':
      return 'Guidance'
    case 'CDC':
      return 'Public-health guidance'
    default:
      return 'Source note'
  }
}

function mapTrustLabel(source: BackendAnalyzeResponse['evidence']['sources'][number]) {
  switch (source.stance) {
    case 'supports':
      return 'Supports claim context'
    case 'contradicts':
      return 'Contradicts claim context'
    case 'neutral':
      return 'Contextual evidence'
    case 'unknown':
      return 'Unresolved evidence'
  }
}

function dedupeSources(
  sources: BackendAnalyzeResponse['evidence']['sources'],
): BackendAnalyzeResponse['evidence']['sources'] {
  const seen = new Set<string>()

  return sources.filter((source) => {
    const signature = [
      source.source_name,
      source.title.trim().toLowerCase(),
      (source.exact_url ?? source.search_url ?? source.url).trim().toLowerCase(),
    ].join('::')

    if (seen.has(signature)) {
      return false
    }

    seen.add(signature)
    return true
  })
}

function mapSource(
  source: BackendAnalyzeResponse['evidence']['sources'][number],
  index: number,
): AnalysisSource {
  const provider = providerMeta[source.source_name as keyof typeof providerMeta]
  const linkType = source.link_type ?? (source.exact_url ? 'record' : source.search_url ? 'search' : 'none')
  const exactUrl = source.exact_url ?? (linkType === 'record' ? source.url : undefined)
  const searchUrl = source.search_url ?? (linkType === 'search' ? source.url : undefined)
  const externalLabel =
    linkType === 'record'
      ? `Open ${source.source_name} record`
      : linkType === 'search'
        ? `Search on ${source.source_name}`
        : undefined

  return {
    id: `${slugify(source.source_name)}-${slugify(source.title)}-${index}`,
    name: source.source_name,
    icon: provider?.icon ?? 'pubmed',
    trustScore: provider?.trustScore ?? 92,
    trustLabel: mapTrustLabel(source),
    snippet: source.snippet,
    evidenceType: mapEvidenceType(source),
    hrefLabel: 'Inspect source detail',
    detailTitle: source.title,
    detailBody: `Evidence stance: ${source.stance}. Relevance score: ${Math.round(
      source.relevance_score * 100,
    )}/100.`,
    recordUrl: exactUrl,
    searchUrl,
    linkType,
    externalLabel,
  }
}

function mapExplainability(
  payload: BackendAnalyzeResponse['explainability'],
): ExplainabilityToken[] {
  if (!payload.highlights.length) {
    return []
  }

  return payload.highlights.slice(0, 6).map((highlight, index) => ({
    id: `token-${index}-${slugify(highlight.text)}`,
    label: highlight.text,
    weight: highlight.weight >= 0.66 ? 'high' : highlight.weight >= 0.4 ? 'medium' : 'low',
  }))
}

function buildEvidenceSummary(
  response: BackendAnalyzeResponse,
  sources: AnalysisSource[],
) {
  if (!sources.length) {
    return 'No trusted source records were returned for this request.'
  }

  const exactRecordCount = sources.filter((source) => source.linkType === 'record').length
  const providerOnlyCount = sources.filter((source) => source.linkType === 'search').length

  return `${response.verdict.summary} Exact records: ${exactRecordCount}. Provider-level search links: ${providerOnlyCount}.`
}

export function mapAnalyzeResponseToResult(
  response: BackendAnalyzeResponse,
  submittedInput: string,
  mode: AnalysisMode,
): AnalysisResult {
  const sources = dedupeSources(response.evidence.sources).map(mapSource)

  return {
    id: response.request_id,
    query: submittedInput,
    mode,
    verdict: mapVerdict(response.verdict.label),
    confidence: Math.round((response.verdict.confidence ?? response.model.confidence) * 100),
    summary: response.presentation?.assistant_summary ?? response.verdict.summary,
    verdictRationale:
      response.presentation?.why_flagged ??
      (response.input.input_type === 'url' && response.input.page_title
        ? `${response.verdict.summary} Source reviewed: ${response.input.page_title}.`
        : response.verdict.summary),
    model: response.model.model_name,
    inferenceStatus: `${response.model.predicted_class_name} prediction on ${response.model.device}`,
    evidenceSummary: response.presentation?.evidence_narrative ?? buildEvidenceSummary(response, sources),
    keyFinding:
      response.presentation?.how_verified ??
      response.explainability.summary ??
      `Evidence query used: ${response.evidence.query}. End-to-end time: ${response.timing_ms.total} ms.`,
    rawModelConfidence: Math.round((response.verdict.raw_model_confidence ?? response.model.confidence) * 100),
    calibrationAdjusted: response.verdict.calibration_adjusted ?? false,
    calibrationNote: response.verdict.calibration_note ?? undefined,
    lastUpdated: 'Live backend result',
    sources,
    explainabilityTokens: mapExplainability(response.explainability),
  }
}

export async function analyzeWithBackend(
  input: string,
  mode: AnalysisMode,
  options?: {
    chatSessionId?: string | null
    clientMessageId?: string | null
  },
): Promise<AnalyzeExecution> {
  const payload =
    mode === 'url'
      ? {
          input_type: 'url' as const,
          url: input.trim(),
          chat_session_id: options?.chatSessionId ?? undefined,
          client_message_id: options?.clientMessageId ?? undefined,
        }
      : {
          input_type: 'text' as const,
          text: input.trim(),
          chat_session_id: options?.chatSessionId ?? undefined,
          client_message_id: options?.clientMessageId ?? undefined,
        }

  try {
    const responseJson = await requestJson<BackendAnalyzeResponse>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    return {
      result: mapAnalyzeResponseToResult(responseJson, input.trim(), mode),
      chatSessionId: responseJson.chat_session_id,
      userMessageId: responseJson.user_message_id,
      assistantMessageId: responseJson.assistant_message_id,
      raw: responseJson,
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw new AnalysisApiError(error.message, error.status, error.code)
    }

    throw error
  }
}
