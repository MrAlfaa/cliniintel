import { motion } from 'framer-motion'
import { useVerifiedSources } from '../hooks/useVerifiedSources'
import { sourceIconLabel } from '../utils/app'

export function VerifiedSourcesPage() {
  const sources = useVerifiedSources()

  return (
    <div className="grid gap-6">
      <section className="surface-panel px-6 py-6 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Verified sources</p>
        <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink-950">
          Trusted evidence repositories used by ClinicalIntel.
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-ink-500">
          Each source is scored for trust, synchronization health, and fit for misinformation review. The interface keeps those signals visible so future backend evidence telemetry can drop in without changing the experience.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sources.map((source, index) => (
          <motion.article
            key={source.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: index * 0.04 }}
            className="surface-panel px-5 py-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-clinical-50 font-display text-lg font-bold text-clinical-800">
                  {sourceIconLabel(source.icon)}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight text-ink-950">{source.name}</h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">
                    {source.syncStatus}
                  </p>
                </div>
              </div>
              <div className="rounded-full bg-clinical-50 px-3 py-1.5 text-sm font-semibold text-clinical-700">
                {source.trustScore}
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-ink-500">{source.description}</p>
          </motion.article>
        ))}
      </section>

      <section className="surface-panel px-6 py-6 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Methodology</p>
        <h3 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-950">
          How source validation works
        </h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            'Authority and editorial quality are scored before a source enters the trusted evidence layer.',
            'Sync status reflects freshness of retrieval metadata and content availability for downstream review.',
            'Trust score combines institutional authority, peer-review strength, and relevance to health-claim verification.',
          ].map((line) => (
            <div key={line} className="rounded-[1.4rem] border border-ink-100 bg-white px-5 py-5 text-sm leading-6 text-ink-600">
              {line}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
