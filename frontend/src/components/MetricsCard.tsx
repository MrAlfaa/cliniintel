interface MetricsCardProps {
  label: string
  value: string
  change: string
}

export function MetricsCard({ label, value, change }: MetricsCardProps) {
  return (
    <section className="surface-panel px-5 py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">{label}</p>
      <div className="mt-4 font-display text-4xl font-bold tracking-tight text-ink-950">{value}</div>
      <p className="mt-3 text-sm text-ink-500">{change}</p>
    </section>
  )
}
