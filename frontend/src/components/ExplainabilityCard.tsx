import type { ExplainabilityToken } from '../types/app'

interface ExplainabilityCardProps {
  tokens: ExplainabilityToken[]
}

const tokenStyles: Record<ExplainabilityToken['weight'], string> = {
  high: 'bg-clinical-900 text-white',
  medium: 'bg-clinical-100 text-clinical-800',
  low: 'bg-ink-100 text-ink-700',
}

export function ExplainabilityCard({ tokens }: ExplainabilityCardProps) {
  return (
    <section className="surface-muted px-5 py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Model cue highlights</p>
      <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-ink-950">
        Phrases influencing the prediction
      </h3>
      <p className="mt-2 text-sm leading-6 text-ink-500">
        These are cue highlights from the model response pattern. They help explain attention areas, not definitive reasoning.
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {tokens.map((token) => (
          <span
            key={token.id}
            className={`rounded-full px-3.5 py-2 text-sm font-semibold ${tokenStyles[token.weight]}`}
          >
            {token.label}
          </span>
        ))}
      </div>
    </section>
  )
}
