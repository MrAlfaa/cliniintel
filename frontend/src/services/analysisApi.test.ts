import { describe, expect, it } from 'vitest'
import { mapAnalyzeResponseToResult } from './analysisApi'

describe('analysisApi mapper', () => {
  it('maps exact backend record URLs without degrading them to provider search pages', () => {
    const result = mapAnalyzeResponseToResult(
      {
        request_id: 'req-1',
        input: {
          input_type: 'text',
          raw_text: 'can sugar reduce covid 19',
          normalized_text: 'can sugar reduce covid 19',
          url: null,
          source_domain: null,
          page_title: null,
        },
        model: {
          model_name: 'final_best_model',
          device: 'cpu',
          predicted_class_name: 'misinformation',
          confidence: 0.91,
        },
        verdict: {
          label: 'Likely Misleading',
          confidence_band: 'strong',
          summary: 'This claim is likely misleading based on classifier output and evidence.',
        },
        explainability: {
          method: 'heuristic',
          highlights: [{ text: 'sugar reduce covid', weight: 0.71 }],
          summary: 'Model cue highlights focused on unsupported treatment language.',
        },
        evidence: {
          query: 'sugar covid 19',
          sources: [
            {
              source_name: 'PubMed',
              title: 'Dietary interventions and COVID-19 outcomes',
              url: 'https://pubmed.ncbi.nlm.nih.gov/123456/',
              exact_url: 'https://pubmed.ncbi.nlm.nih.gov/123456/',
              search_url: 'https://pubmed.ncbi.nlm.nih.gov/?term=sugar+covid+19',
              link_type: 'record',
              snippet: 'No evidence shows sugar reduces COVID-19 severity or infection risk.',
              stance: 'contradicts',
              relevance_score: 0.88,
            },
          ],
        },
        timing_ms: {
          total: 820,
        },
      },
      'can sugar reduce covid 19',
      'claim',
    )

    expect(result.query).toBe('can sugar reduce covid 19')
    expect(result.sources[0].recordUrl).toBe('https://pubmed.ncbi.nlm.nih.gov/123456/')
    expect(result.sources[0].linkType).toBe('record')
    expect(result.sources[0].externalLabel).toBe('Open PubMed record')
  })

  it('maps provider-level links honestly as search actions instead of exact records', () => {
    const result = mapAnalyzeResponseToResult(
      {
        request_id: 'req-2',
        input: {
          input_type: 'text',
          raw_text: 'claim',
          normalized_text: 'claim',
          url: null,
          source_domain: null,
          page_title: null,
        },
        model: {
          model_name: 'final_best_model',
          device: 'cpu',
          predicted_class_name: 'true',
          confidence: 0.82,
        },
        verdict: {
          label: 'Uncertain',
          confidence_band: 'moderate',
          summary: 'Evidence is mixed.',
        },
        explainability: {
          method: 'heuristic',
          highlights: [],
          summary: 'Model cue highlights unavailable.',
        },
        evidence: {
          query: 'claim',
          sources: [
            {
              source_name: 'WHO',
              title: 'WHO search result',
              url: 'https://www.who.int/search?query=claim',
              exact_url: null,
              search_url: 'https://www.who.int/search?query=claim',
              link_type: 'search',
              snippet: 'Provider-level context only.',
              stance: 'neutral',
              relevance_score: 0.44,
            },
          ],
        },
        timing_ms: {
          total: 640,
        },
      },
      'claim',
      'claim',
    )

    expect(result.sources[0].recordUrl).toBeUndefined()
    expect(result.sources[0].searchUrl).toBe('https://www.who.int/search?query=claim')
    expect(result.sources[0].linkType).toBe('search')
    expect(result.sources[0].externalLabel).toBe('Search on WHO')
  })
})
