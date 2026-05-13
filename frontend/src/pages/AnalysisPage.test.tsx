import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AnalysisPage } from './AnalysisPage'
import { AnalysisWorkspaceProvider } from '../context/AnalysisWorkspaceProvider'

async function renderAnalysisPage() {
  render(
    <AnalysisWorkspaceProvider>
      <MemoryRouter>
        <AnalysisPage />
      </MemoryRouter>
    </AnalysisWorkspaceProvider>,
  )

  await screen.findByRole('textbox')
}

function mockAnalyzeResponse() {
  return {
    request_id: 'req-123',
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
      summary:
        'This claim is likely misleading based on classifier output and currently retrieved evidence.',
    },
    explainability: {
      method: 'heuristic',
      highlights: [{ text: 'sugar reduce covid', weight: 0.78 }],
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
  }
}

describe('AnalysisPage', () => {
  it('uses the backend response and preserves the exact submitted query', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/api/auth/me')) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }),
          }
        }
        if (url.includes('/api/chat/sessions')) {
          return {
            ok: true,
            json: async () => [],
          }
        }
        return {
          ok: true,
          json: async () => mockAnalyzeResponse(),
        }
      }),
    )

    await renderAnalysisPage()

    fireEvent.change(await screen.findByRole('textbox'), {
      target: { value: 'can sugar reduce covid 19' },
    })
    await waitFor(() => {
      expect(screen.getByRole('textbox')).toHaveValue('can sugar reduce covid 19')
      expect(screen.getByRole('button', { name: /Run verification/i })).not.toBeDisabled()
    })
    fireEvent.click(screen.getByRole('button', { name: /Run verification/i }))

    expect(await screen.findByText(/ClinicalIntel is verifying this input/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getAllByText('can sugar reduce covid 19').length).toBeGreaterThan(0)
      expect(screen.getByText(/Live backend result/i)).toBeInTheDocument()
      expect(screen.getAllByText(/Likely Misleading/i).length).toBeGreaterThan(0)
    })
  })

  it('shows an explicit offline demo fallback instead of mapping to an unrelated canned claim', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/api/auth/me')) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }),
          }
        }
        if (url.includes('/api/chat/sessions')) {
          return {
            ok: true,
            json: async () => [],
          }
        }
        throw new Error('network down')
      }),
    )

    await renderAnalysisPage()

    fireEvent.change(await screen.findByRole('textbox'), {
      target: { value: 'can sugar reduce covid 19' },
    })
    await waitFor(() => {
      expect(screen.getByRole('textbox')).toHaveValue('can sugar reduce covid 19')
      expect(screen.getByRole('button', { name: /Run verification/i })).not.toBeDisabled()
    })
    fireEvent.click(screen.getByRole('button', { name: /Run verification/i }))

    await waitFor(() => {
      expect(screen.getAllByText(/Offline demo mode/i).length).toBeGreaterThan(0)
      expect(screen.getAllByText(/No exact demo example exists for this input/i).length).toBeGreaterThan(0)
      expect(screen.getAllByText('can sugar reduce covid 19').length).toBeGreaterThan(0)
    })
    expect(screen.getByText(/To avoid misleading output, the system keeps your original query/i)).toBeInTheDocument()
  })
})
