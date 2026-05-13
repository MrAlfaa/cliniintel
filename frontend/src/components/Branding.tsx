import BiotechRoundedIcon from '@mui/icons-material/BiotechRounded'
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import type { FeatureHighlight } from '../types/models'
import styles from './Branding.module.css'

const featureIconMap = {
  'BioBERT Analysis Engine': <BiotechRoundedIcon fontSize="small" />,
  'Verified Evidence Sources': <FactCheckRoundedIcon fontSize="small" />,
  'Explainable AI Verdicts': <VisibilityRoundedIcon fontSize="small" />,
}

export function BrandBlock({
  title = 'ClinicalIntel',
  subtitle = 'Health misinformation detection system',
}: {
  title?: string
  subtitle?: string
}) {
  return (
    <div className={styles.brandLockup}>
      <div className={styles.brandMark}>
        <BiotechRoundedIcon fontSize="small" />
      </div>
      <div className={styles.brandText}>
        <span className={styles.brandName}>{title}</span>
        <span className={styles.brandSubline}>{subtitle}</span>
      </div>
    </div>
  )
}

export function FeatureHighlightCard({ feature }: { feature: FeatureHighlight }) {
  return (
    <article className={styles.featureCard}>
      <div className={styles.featureHeader}>
        <div className={styles.featureIcon}>
          {featureIconMap[feature.title as keyof typeof featureIconMap] ?? (
            <BiotechRoundedIcon fontSize="small" />
          )}
        </div>
        <h3 className={styles.featureTitle}>{feature.title}</h3>
      </div>
      <p className={styles.featureDescription}>{feature.description}</p>
    </article>
  )
}
