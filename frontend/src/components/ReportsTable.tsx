import { ArrowUpRight, Download } from 'lucide-react'
import type { ReportRow } from '../types/app'
import { verdictLabel, verdictTone } from '../utils/app'

interface ReportsTableProps {
  rows: ReportRow[]
  onView: (row: ReportRow) => void
  onExportText: (row: ReportRow) => void
  onExportPdf: (row: ReportRow) => void
}

export function ReportsTable({ rows, onView, onExportText, onExportPdf }: ReportsTableProps) {
  return (
    <div className="surface-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-ink-100">
          <thead className="bg-ink-50/70">
            <tr className="text-left text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">
              <th className="px-5 py-4">Claim analyzed</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Final verdict</th>
              <th className="px-5 py-4">Confidence</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 bg-white">
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="px-5 py-5">
                  <div className="max-w-[32rem] text-sm font-semibold leading-6 text-ink-900">{row.claim}</div>
                  <div className="mt-1 text-xs text-ink-400">{row.id}</div>
                </td>
                <td className="px-5 py-5 text-sm text-ink-500">{row.date}</td>
                <td className="px-5 py-5">
                  <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${verdictTone(row.verdict)}`}>
                    {verdictLabel(row.verdict)}
                  </span>
                </td>
                <td className="px-5 py-5 text-sm font-semibold text-ink-900">{row.confidence}%</td>
                <td className="px-5 py-5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onView(row)}
                      className="focus-ring inline-flex items-center gap-1 text-sm font-semibold text-clinical-700"
                    >
                      View
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportPdf(row)}
                      className="focus-ring inline-flex items-center gap-1 text-sm font-semibold text-ink-500"
                    >
                      PDF
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportText(row)}
                      className="focus-ring inline-flex items-center gap-1 text-sm font-semibold text-ink-500"
                    >
                      Text
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
