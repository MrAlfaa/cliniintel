import type { ReactNode } from 'react'

interface EvidenceCardProps {
  title: string
  eyebrow?: string
  children: ReactNode
}

export function EvidenceCard({ title, eyebrow, children }: EvidenceCardProps) {
  return (
    <section className="surface-muted px-5 py-5">
      {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">{eyebrow}</p> : null}
      <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-ink-950">{title}</h3>
      <div className="mt-4 text-sm leading-6 text-ink-600">{children}</div>
    </section>
  )
}
