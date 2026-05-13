import { motion } from 'framer-motion'

interface ConfidenceMeterProps {
  value: number
}

function confidenceBand(value: number) {
  if (value >= 85) {
    return 'strong'
  }

  if (value >= 65) {
    return 'moderate'
  }

  return 'uncertain'
}

export function ConfidenceMeter({ value }: ConfidenceMeterProps) {
  const band = confidenceBand(value)

  return (
    <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
      <p className="text-xs font-semibold text-ink-400">Calibrated confidence</p>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="font-display text-3xl font-bold tracking-tight text-ink-950">{value}%</div>
        <span className="text-sm font-semibold capitalize text-ink-500">{band}</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="h-full rounded-full bg-clinical-900"
        />
      </div>
    </section>
  )
}
