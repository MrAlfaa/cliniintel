import { useDeferredValue, useMemo, useState } from 'react'
import { ArrowRight, FileSearch, Search, ShieldCheck, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useResearchFeed } from '../hooks/useResearchFeed'
import type { FeedEntry } from '../types/app'

const feedFilters = ['All', 'Verifiable', 'Misleading', 'Neutral / Emerging'] as const

export function ResearchFeedPage() {
  const { entries, source, isLoading } = useResearchFeed()
  const navigate = useNavigate()
  const [activeFilter, setActiveFilter] = useState<(typeof feedFilters)[number]>('All')
  const [search, setSearch] = useState('')
  const [selectedEntry, setSelectedEntry] = useState<FeedEntry | null>(null)
  const deferredSearch = useDeferredValue(search)

  const filteredEntries = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase()

    return entries.filter((entry) => {
      const matchesFilter =
        activeFilter === 'All' ||
        (activeFilter === 'Verifiable' && entry.verdict === 'verifiable') ||
        (activeFilter === 'Misleading' && entry.verdict === 'misleading') ||
        (activeFilter === 'Neutral / Emerging' && entry.verdict === 'neutral-emerging')

      const matchesQuery =
        query.length === 0 ||
        entry.claim.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        entry.sourceLabel.toLowerCase().includes(query)

      return matchesFilter && matchesQuery
    })
  }, [activeFilter, deferredSearch, entries])

  return (
    <div className="grid gap-6">
      <section className="surface-panel px-6 py-6 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Research feed</p>
        <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-display text-4xl font-bold tracking-tight text-ink-950">
              Monitor a stream of medical claims and findings.
            </h2>
            <p className="mt-3 text-base leading-7 text-ink-500">
              This feed is designed as a research intelligence surface, surfacing verdict status, summary context, and supporting source labels without drifting into social or dashboard clutter.
            </p>
          </div>
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search claim stream"
              className="focus-ring w-full rounded-full border border-ink-200 bg-white py-3 pl-11 pr-4 text-sm text-ink-700 placeholder:text-ink-400"
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {feedFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`focus-ring rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeFilter === filter
                  ? 'bg-clinical-900 text-white'
                  : 'border border-ink-200 bg-white text-ink-600 hover:text-ink-900'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border border-clinical-100 bg-clinical-50 px-4 py-3 text-sm font-medium text-clinical-800">
          {isLoading
            ? 'Loading feed entries...'
            : source === 'backend'
              ? 'Live feed: entries are derived from saved ClinicalIntel analyses.'
              : 'Sample feed: showing curated examples until backend analysis history is available.'}
        </div>
      </section>

      <section className="grid gap-4">
        {filteredEntries.map((entry, index) => (
          <motion.article
            key={entry.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: index * 0.03 }}
            className="surface-panel px-6 py-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-4xl">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-clinical-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-clinical-700">
                    {entry.category}
                  </span>
                  <span className="text-sm font-medium text-ink-400">{entry.sourceLabel}</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink-950">
                  {entry.claim}
                </h3>
                <p className="mt-3 max-w-3xl text-base leading-7 text-ink-500">{entry.summary}</p>
              </div>

              <div className="grid min-w-[200px] gap-3">
                <div className="rounded-[1.4rem] border border-ink-100 bg-white px-4 py-4 text-right shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Confidence</p>
                  <div className="mt-2 font-display text-3xl font-bold text-ink-950">{entry.confidence}%</div>
                </div>
                <div className="rounded-[1.4rem] border border-clinical-100 bg-clinical-50 px-4 py-4 text-sm font-semibold text-clinical-700">
                  {entry.verdict === 'neutral-emerging' ? 'Neutral / Emerging' : entry.verdict === 'verifiable' ? 'Verifiable' : 'Misleading'}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEntry(entry)}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-clinical-900 px-4 py-3 text-sm font-semibold text-white shadow-sm"
                >
                  Open finding
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </section>

      {selectedEntry ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink-950/30 p-4 backdrop-blur-sm sm:p-6">
          <motion.aside
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-white/70 bg-white p-6 shadow-panel"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">
                  Finding detail
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-950">
                  {selectedEntry.category}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="focus-ring rounded-full border border-ink-200 p-2 text-ink-500"
                aria-label="Close finding detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-[1.5rem] bg-clinical-900 px-5 py-5 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
                <FileSearch className="h-4 w-4" />
                Research finding
              </div>
              <p className="mt-3 text-lg font-semibold leading-7">{selectedEntry.claim}</p>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.25rem] border border-ink-100 bg-ink-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Verdict</p>
                <p className="mt-2 text-lg font-semibold text-ink-950">
                  {selectedEntry.verdict === 'neutral-emerging'
                    ? 'Neutral / Emerging'
                    : selectedEntry.verdict === 'verifiable'
                      ? 'Verifiable'
                      : 'Misleading'}
                </p>
              </div>
              <div className="rounded-[1.25rem] border border-ink-100 bg-ink-50 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Confidence</p>
                <p className="mt-2 text-lg font-semibold text-ink-950">{selectedEntry.confidence}%</p>
              </div>
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-ink-100 px-5 py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">Summary</p>
              <p className="mt-2 text-sm leading-6 text-ink-600">{selectedEntry.summary}</p>
            </div>

            <div className="mt-4 rounded-[1.5rem] border border-ink-100 px-5 py-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                <ShieldCheck className="h-4 w-4 text-clinical-700" />
                Source context
              </div>
              <p className="mt-3 text-sm leading-6 text-ink-600">
                {selectedEntry.evidenceSummary ?? 'Evidence detail is not available for this feed entry.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(selectedEntry.sourceNotes?.length ? selectedEntry.sourceNotes : [selectedEntry.sourceLabel]).map((note) => (
                  <span key={note} className="rounded-full bg-clinical-50 px-3 py-1 text-xs font-semibold text-clinical-700">
                    {note}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/app/analysis?claim=${encodeURIComponent(selectedEntry.claim)}`)}
              className="focus-ring mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-clinical-900 px-4 py-3 text-sm font-semibold text-white"
            >
              Analyze similar claim
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.aside>
        </div>
      ) : null}
    </div>
  )
}
