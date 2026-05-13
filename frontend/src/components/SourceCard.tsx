import { Activity, BookOpenText, ExternalLink, FileText, ShieldCheck } from 'lucide-react'
import type { AnalysisSource, SourceIconKey } from '../types/app'

interface SourceCardProps {
  source: AnalysisSource
  onOpen: (source: AnalysisSource) => void
}

function sourceIcon(icon: SourceIconKey) {
  switch (icon) {
    case 'pubmed':
      return <Activity className="h-4 w-4" />
    case 'who':
      return <ShieldCheck className="h-4 w-4" />
    case 'cdc':
      return <ShieldCheck className="h-4 w-4" />
    case 'lancet':
      return <FileText className="h-4 w-4" />
    case 'mayo':
      return <BookOpenText className="h-4 w-4" />
    case 'nejm':
      return <FileText className="h-4 w-4" />
  }
}

export function SourceCard({ source, onOpen }: SourceCardProps) {
  return (
    <article className="rounded-[1.1rem] border border-ink-150 bg-white px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-clinical-50 text-clinical-800">
          {sourceIcon(source.icon)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="font-semibold text-ink-900">{source.name}</h4>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-400">
                {source.evidenceType}
              </p>
            </div>
            <span className="rounded-full bg-clinical-50 px-3 py-1 text-xs font-semibold text-clinical-700">
              {source.trustScore}/100
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-ink-600">{source.snippet}</p>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-500">
            <button
              type="button"
              onClick={() => onOpen(source)}
              className="focus-ring inline-flex items-center gap-1 font-semibold text-clinical-700"
            >
              {source.name} detail
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
