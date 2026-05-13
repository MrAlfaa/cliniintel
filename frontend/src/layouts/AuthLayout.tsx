import ScienceRoundedIcon from '@mui/icons-material/ScienceRounded'
import type { PropsWithChildren } from 'react'
import type { FeatureHighlight } from '../types/models'
import { BrandBlock, FeatureHighlightCard } from '../components/Branding'
import styles from './AuthLayout.module.css'

export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  heroHeadline,
  heroCopy,
  features,
  footerMetaLeft,
  footerMetaRight,
  children,
}: PropsWithChildren<{
  eyebrow: string
  title: string
  subtitle: string
  heroHeadline: string
  heroCopy: string
  features: FeatureHighlight[]
  footerMetaLeft: string
  footerMetaRight: string
}>) {
  return (
    <div className={`page-shell ${styles.wrapper}`}>
      <div className="grain-overlay" />
      <div className={styles.frame}>
        <section className={styles.panel}>
          <BrandBlock />
          <div className={styles.eyebrow}>
            <ScienceRoundedIcon fontSize="inherit" />
            {eyebrow}
          </div>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <div className={styles.formBlock}>{children}</div>
        </section>

        <section className={styles.heroPanel}>
          <div className={styles.visualTop} />
          <div className={styles.visualBottom} />
          <div className={styles.network} aria-hidden="true">
            <svg viewBox="0 0 320 320" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="80" cy="80" r="8" fill="#004649" />
              <circle cx="210" cy="64" r="10" fill="#00416B" />
              <circle cx="260" cy="150" r="6" fill="#005F63" />
              <circle cx="118" cy="172" r="12" fill="#004649" />
              <circle cx="212" cy="244" r="9" fill="#00416B" />
              <circle cx="68" cy="246" r="7" fill="#005F63" />
              <path d="M80 80L210 64M210 64L260 150M260 150L212 244M212 244L118 172M118 172L68 246M118 172L210 64M80 80L118 172" stroke="#4C616C" strokeWidth="2.5" />
            </svg>
          </div>
          <div>
            <h2 className={styles.heroHeadline}>{heroHeadline}</h2>
            <p className={styles.heroCopy}>{heroCopy}</p>
            <div className={styles.featureList}>
              {features.map((feature) => (
                <FeatureHighlightCard key={feature.id} feature={feature} />
              ))}
            </div>
          </div>
          <div className={styles.metaRow}>
            <span>{footerMetaLeft}</span>
            <span>{footerMetaRight}</span>
          </div>
        </section>
      </div>
    </div>
  )
}
