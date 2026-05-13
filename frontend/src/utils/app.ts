import type { SourceIconKey, Verdict } from '../types/app'

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function verdictLabel(verdict: Verdict) {
  switch (verdict) {
    case 'likely-verifiable':
      return 'Likely Verifiable'
    case 'likely-misleading':
      return 'Likely Misleading'
    case 'uncertain':
      return 'Uncertain'
    case 'needs-more-evidence':
      return 'Needs More Evidence'
  }
}

export function verdictTone(verdict: Verdict) {
  switch (verdict) {
    case 'likely-verifiable':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100'
    case 'likely-misleading':
      return 'bg-rose-50 text-rose-700 ring-rose-100'
    case 'uncertain':
      return 'bg-amber-50 text-amber-700 ring-amber-100'
    case 'needs-more-evidence':
      return 'bg-slate-100 text-slate-700 ring-slate-200'
  }
}

export function sourceIconLabel(icon: SourceIconKey) {
  switch (icon) {
    case 'pubmed':
      return 'P'
    case 'who':
      return 'W'
    case 'cdc':
      return 'C'
    case 'lancet':
      return 'L'
    case 'mayo':
      return 'M'
    case 'nejm':
      return 'N'
  }
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
