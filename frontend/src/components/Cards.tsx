import type { ReactNode } from 'react'
import type {
  ActivityItem,
  AnalysisReport,
  AnalysisSummary,
  DashboardStat,
  ResearchFeedItem,
  ResearchSuggestion,
  VerifiedSource,
} from '../types/models'
import styles from './Cards.module.css'

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle: string
  action?: ReactNode
}) {
  return (
    <div className={styles.sectionHeader}>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: 'neutral' | 'warning' | 'danger' | 'success'
  children: ReactNode
}) {
  const className =
    tone === 'danger'
      ? styles.badgeDanger
      : tone === 'warning'
        ? styles.badgeWarning
        : tone === 'success'
          ? styles.badgeSuccess
          : styles.badge

  return <span className={className}>{children}</span>
}

export function FilterBar({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div className={styles.pillRow}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={option === value ? styles.filterPillActive : styles.filterPill}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export function StatCard({ stat }: { stat: DashboardStat }) {
  return (
    <article className={`${styles.card} ${styles.statCard}`}>
      <div className={styles.statLabel}>{stat.label}</div>
      <div className={styles.statValue}>{stat.value}</div>
      {stat.change ? (
        <div className={styles.cardMeta} style={{ marginTop: '0.4rem' }}>
          {stat.change}
        </div>
      ) : null}
    </article>
  )
}

export function InsightCard({ item }: { item: AnalysisSummary | ActivityItem | ResearchSuggestion }) {
  const title = item.title
  const meta = 'updatedAt' in item ? item.updatedAt : 'timestamp' in item ? item.timestamp : item.category
  const description =
    'summary' in item ? item.summary : 'description' in item ? item.description : item.title

  return (
    <article className={`${styles.card} ${styles.insightCard}`}>
      <div className={styles.titleRow}>
        <div>
          <h3 className={styles.cardTitle}>{title}</h3>
          <div className={styles.cardMeta}>{meta}</div>
        </div>
      </div>
      <p className={styles.cardCopy}>{description}</p>
    </article>
  )
}

export function FeedItemCard({ item }: { item: ResearchFeedItem }) {
  const tone =
    item.verdict === 'misleading'
      ? 'danger'
      : item.verdict === 'verifiable'
        ? 'success'
        : 'warning'

  return (
    <article className={`${styles.card} ${styles.feedCard}`}>
      <div className={styles.titleRow}>
        <div>
          <h3 className={styles.cardTitle}>{item.title}</h3>
          <div className={styles.cardMeta}>{item.source}</div>
        </div>
        <StatusBadge tone={tone}>{item.topic}</StatusBadge>
      </div>
      <p className={styles.cardCopy}>{item.summary}</p>
      <div className={styles.splitLine}>
        <span className={styles.cardMeta}>Priority: {item.priority}</span>
        <span className={styles.metric}>{item.confidence.toFixed(1)}%</span>
      </div>
    </article>
  )
}

export function EvidenceSourceCard({ source }: { source: VerifiedSource }) {
  return (
    <article className={`${styles.card} ${styles.sourceCard}`}>
      <div className={styles.titleRow}>
        <div>
          <h3 className={styles.cardTitle}>{source.name}</h3>
          <div className={styles.cardMeta}>{source.category}</div>
        </div>
        <StatusBadge tone={source.status === 'active' ? 'success' : 'warning'}>
          {source.status === 'active' ? 'Active' : 'Syncing'}
        </StatusBadge>
      </div>
      <p className={styles.cardCopy}>{source.notes}</p>
      <div className={styles.splitLine}>
        <span className={styles.cardMeta}>Last sync: {source.lastSync}</span>
        <span className={styles.metric}>{source.trustScore.toFixed(1)}%</span>
      </div>
    </article>
  )
}

export function ReportSummaryCard({ report }: { report: AnalysisReport }) {
  const tone =
    report.verdict === 'misleading'
      ? 'danger'
      : report.verdict === 'verified'
        ? 'success'
        : 'warning'

  return (
    <article className={`${styles.card} ${styles.reportCard}`}>
      <div className={styles.titleRow}>
        <div>
          <h3 className={styles.cardTitle}>{report.claim}</h3>
          <div className={styles.cardMeta}>
            {report.id} - {report.generatedAt}
          </div>
        </div>
        <StatusBadge tone={tone}>{report.verdict}</StatusBadge>
      </div>
      <div className={styles.splitLine}>
        <span className={styles.cardMeta}>Confidence score</span>
        <span className={styles.metric}>{report.confidence}%</span>
      </div>
    </article>
  )
}

export function EmptyState({
  title,
  copy,
}: {
  title: string
  copy: string
}) {
  return (
    <div className={`${styles.card} ${styles.emptyState}`}>
      <strong>{title}</strong>
      <p>{copy}</p>
    </div>
  )
}
