import { useDeferredValue, useMemo, useState } from 'react'
import { ArrowDownWideNarrow, Download, Filter, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { MetricsCard } from '../components/MetricsCard'
import { ReportsTable } from '../components/ReportsTable'
import { useReports } from '../hooks/useReports'
import type { ReportRow } from '../types/app'
import { downloadReportPdf, downloadReportText } from '../services/reportExport'
import { verdictLabel } from '../utils/app'

const verdictOptions = ['All', 'Likely Verifiable', 'Likely Misleading', 'Needs More Evidence'] as const

export function ReportsPage() {
  const { metrics, rows, source, isLoading, getReportDetail } = useReports()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof verdictOptions)[number]>('All')
  const [sortDirection, setSortDirection] = useState<'newest' | 'oldest'>('newest')
  const [selectedReport, setSelectedReport] = useState<ReportRow | null>(null)
  const deferredQuery = useDeferredValue(query)

  const filteredRows = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase()

    const nextRows = rows.filter((row) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        row.claim.toLowerCase().includes(normalizedQuery) ||
        row.id.toLowerCase().includes(normalizedQuery)

      const matchesFilter =
        filter === 'All' ||
        (filter === 'Likely Verifiable' && row.verdict === 'likely-verifiable') ||
        (filter === 'Likely Misleading' && row.verdict === 'likely-misleading') ||
        (filter === 'Needs More Evidence' && row.verdict === 'needs-more-evidence')

      return matchesQuery && matchesFilter
    })

    return nextRows.toSorted((a, b) => {
      const comparison = Date.parse(b.date) - Date.parse(a.date)
      return sortDirection === 'newest' ? comparison : -comparison
    })
  }, [deferredQuery, filter, rows, sortDirection])

  async function viewReport(row: ReportRow) {
    const detail = await getReportDetail(row)
    setSelectedReport(detail)
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric) => (
          <MetricsCard key={metric.id} label={metric.label} value={metric.value} change={metric.change} />
        ))}
      </div>

      <section className="surface-panel px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Reports registry</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink-950">
              Elegant review and export for analyzed claims.
            </h2>
            <p className="mt-3 max-w-3xl text-base leading-7 text-ink-500">
              Filter and sort the analyzed-claim registry without turning the page into a dense admin grid.
            </p>
            <div className="mt-4 inline-flex rounded-full border border-clinical-100 bg-clinical-50 px-3 py-1.5 text-xs font-semibold text-clinical-700">
              {isLoading
                ? 'Loading reports...'
                : source === 'backend'
                  ? 'Live registry from Mongo analysis history'
                  : 'Sample registry with local saved reports when available'}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_auto_auto]">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search claim or report id"
              className="focus-ring rounded-full border border-ink-200 bg-white px-4 py-3 text-sm text-ink-700 placeholder:text-ink-400"
            />
            <div className="flex items-center rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700">
              <Filter className="mr-2 h-4 w-4" />
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value as (typeof verdictOptions)[number])}
                className="bg-transparent"
                aria-label="Filter reports"
              >
                {verdictOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setSortDirection((current) => (current === 'newest' ? 'oldest' : 'newest'))}
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700"
            >
              <ArrowDownWideNarrow className="h-4 w-4" />
              Sort {sortDirection}
            </button>
          </div>
        </div>
      </section>

      <ReportsTable
        rows={filteredRows}
        onView={(row) => void viewReport(row)}
        onExportText={downloadReportText}
        onExportPdf={downloadReportPdf}
      />

      {selectedReport ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink-950/30 p-4 backdrop-blur-sm sm:p-6">
          <motion.aside
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-white/70 bg-white p-6 shadow-panel"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Report detail</p>
                <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-950">
                  {selectedReport.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="focus-ring rounded-full border border-ink-200 p-2 text-ink-500"
                aria-label="Close report detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-[1.5rem] bg-clinical-900 px-5 py-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">Claim analyzed</p>
              <p className="mt-3 text-lg font-semibold leading-7">{selectedReport.claim}</p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[1.25rem] border border-ink-100 bg-ink-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Verdict</p>
                <p className="mt-2 text-sm font-semibold text-ink-950">{verdictLabel(selectedReport.verdict)}</p>
              </div>
              <div className="rounded-[1.25rem] border border-ink-100 bg-ink-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Confidence</p>
                <p className="mt-2 text-sm font-semibold text-ink-950">{selectedReport.confidence}%</p>
              </div>
              <div className="rounded-[1.25rem] border border-ink-100 bg-ink-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Source</p>
                <p className="mt-2 text-sm font-semibold text-ink-950">{selectedReport.source ?? 'sample'}</p>
              </div>
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-ink-100 px-5 py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Summary</p>
              <p className="mt-2 text-sm leading-6 text-ink-600">
                {selectedReport.summary ?? 'Only summary metadata is available for this report.'}
              </p>
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-ink-100 px-5 py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Evidence counts</p>
              <pre className="mt-3 overflow-x-auto rounded-2xl bg-ink-50 p-4 text-xs text-ink-600">
                {JSON.stringify(selectedReport.evidenceCounts ?? {}, null, 2)}
              </pre>
            </div>

            <button
              type="button"
              onClick={() => downloadReportPdf(selectedReport)}
              className="focus-ring mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-clinical-900 px-4 py-3 text-sm font-semibold text-white"
            >
              <Download className="h-4 w-4" />
              Download PDF report
            </button>
            <button
              type="button"
              onClick={() => downloadReportText(selectedReport)}
              className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700"
            >
              <Download className="h-4 w-4" />
              Download text summary
            </button>
          </motion.aside>
        </div>
      ) : null}
    </div>
  )
}
