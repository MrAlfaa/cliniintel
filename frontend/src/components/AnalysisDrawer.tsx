import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

interface AnalysisDrawerProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

export function AnalysisDrawer({
  open,
  title,
  description,
  onClose,
  children,
}: AnalysisDrawerProps) {
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-ink-950/25 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-y-4 right-4 z-50 flex w-[min(520px,calc(100vw-2rem))] flex-col rounded-[2rem] border border-white/80 bg-white/96 shadow-panel backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">
                  ClinicalIntel detail
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-950">
                  {title}
                </h2>
                {description ? <p className="mt-2 text-sm leading-6 text-ink-500">{description}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="focus-ring rounded-full border border-ink-200 bg-white p-2 text-ink-500"
                aria-label="Close detail drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  )
}
