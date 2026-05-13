import { useEffect, useState } from 'react'
import type { ReportMetric, ReportRow } from '../types/app'
import { mockApi } from '../services/mockApi'
import { getReportDetailFromBackend, getReportsFromBackend } from '../services/workspaceApi'

interface ReportsState {
  metrics: ReportMetric[]
  rows: ReportRow[]
  source: 'backend' | 'sample'
  isLoading: boolean
}

const initialState: ReportsState = {
  metrics: [],
  rows: [],
  source: 'sample',
  isLoading: true,
}

const savedReportsKey = 'clinicalintel.savedReports'

function localSavedReports(): ReportRow[] {
  try {
    const raw = window.localStorage.getItem(savedReportsKey)
    if (!raw) {
      return []
    }

    const parsed = JSON.parse(raw) as Array<{
      id: string
      query: string
      verdict: ReportRow['verdict']
      confidence: number
      savedAt: string
    }>

    return parsed.map((item) => ({
      id: item.id,
      claim: item.query,
      date: new Date(item.savedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      verdict: item.verdict,
      confidence: item.confidence,
      source: 'local',
      summary: 'Saved locally from the Analysis workspace. Full backend detail may be unavailable for this prototype entry.',
    }))
  } catch {
    return []
  }
}

function mergeRows(primary: ReportRow[], localRows: ReportRow[]) {
  const seen = new Set(primary.map((row) => row.id))
  return [...primary, ...localRows.filter((row) => !seen.has(row.id))]
}

export function useReports() {
  const [state, setState] = useState<ReportsState>(initialState)

  useEffect(() => {
    let cancelled = false

    async function loadReports() {
      const localRows = localSavedReports()

      try {
        const backendReports = await getReportsFromBackend()
        if (!cancelled && backendReports.rows.length > 0) {
          setState({
            metrics: backendReports.metrics,
            rows: mergeRows(backendReports.rows, localRows),
            source: 'backend',
            isLoading: false,
          })
          return
        }
      } catch {
        // Fall back to curated sample reports when backend reporting is unavailable.
      }

      const sampleReports = await mockApi.getReports()
      if (!cancelled) {
        setState({
          metrics: sampleReports.metrics,
          rows: mergeRows(sampleReports.rows.map((row) => ({ ...row, source: 'sample' })), localRows),
          source: 'sample',
          isLoading: false,
        })
      }
    }

    void loadReports()

    return () => {
      cancelled = true
    }
  }, [])

  async function getReportDetail(row: ReportRow) {
    if (row.source === 'backend') {
      try {
        return await getReportDetailFromBackend(row.id)
      } catch {
        return row
      }
    }

    return row
  }

  return { ...state, getReportDetail }
}
