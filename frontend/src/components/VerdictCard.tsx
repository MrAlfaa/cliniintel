import { motion } from 'framer-motion'
import type { Verdict } from '../types/app'
import { cn, verdictLabel } from '../utils/app'

interface VerdictCardProps {
  verdict: Verdict
  rationale: string
}

export function VerdictCard({ verdict, rationale }: VerdictCardProps) {
  const tone = {
    'likely-verifiable': 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
    'likely-misleading': 'border-rose-200 bg-rose-50/70 text-rose-950',
    uncertain: 'border-amber-200 bg-amber-50/70 text-amber-950',
    'needs-more-evidence': 'border-slate-200 bg-slate-50/70 text-slate-950',
  }[verdict]

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={cn('rounded-[1.55rem] border p-5', tone)}
    >
      <p className="text-xs font-semibold text-current/70">Current verdict</p>
      <h2 className="mt-3 font-display text-[2rem] font-bold tracking-tight">{verdictLabel(verdict)}</h2>
      <p className="mt-2 text-sm leading-6 text-current/70">{rationale}</p>
    </motion.section>
  )
}
