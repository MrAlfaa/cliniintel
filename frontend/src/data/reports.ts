import type { ReportMetric, ReportRow } from '../types/app'

export const reportMetrics: ReportMetric[] = [
  { id: 'claims-verified', label: 'Claims verified', value: '1,284', change: '+12% this month' },
  { id: 'misleading-flagged', label: 'Misleading flagged', value: '342', change: '+4 new today' },
  { id: 'avg-confidence', label: 'Average confidence', value: '94.8%', change: 'Stable trend' },
]

export const reportRows: ReportRow[] = [
  {
    id: 'CI-1042',
    claim: 'Do COVID-19 vaccines reduce severe disease?',
    date: 'Apr 09, 2026',
    verdict: 'likely-verifiable',
    confidence: 91,
  },
  {
    id: 'CI-1038',
    claim: 'Can sugar cure cancer?',
    date: 'Apr 08, 2026',
    verdict: 'likely-misleading',
    confidence: 97,
  },
  {
    id: 'CI-1031',
    claim: 'Does insulin manage diabetes?',
    date: 'Apr 07, 2026',
    verdict: 'likely-verifiable',
    confidence: 95,
  },
  {
    id: 'CI-1026',
    claim: 'https://healthblog.example/articles/hot-water-kills-viruses',
    date: 'Apr 06, 2026',
    verdict: 'needs-more-evidence',
    confidence: 64,
  },
]
