import { AnimatePresence, motion } from 'framer-motion'
import { Bot, LoaderCircle, Radar } from 'lucide-react'

interface LoadingAnalysisStateProps {
  currentStage: string
  stages: string[]
}

export function LoadingAnalysisState({ currentStage, stages }: LoadingAnalysisStateProps) {
  return (
    <section className="surface-panel overflow-hidden px-6 py-6 sm:px-8">
      <div className="flex flex-col gap-4 border-b border-ink-100 pb-5 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-clinical-900 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Agent workflow</p>
            <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-950">
              ClinicalIntel is verifying this input
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">
              The workspace is mapping claim language, checking retrieval cues, comparing trusted sources, and composing a cautious verification summary.
            </p>
          </div>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-clinical-100 bg-clinical-50 px-3 py-1.5 text-xs font-semibold text-clinical-700">
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          Live analysis
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        {stages.map((stage, index) => {
          const isActive = stage === currentStage
          const isCompleted = stages.indexOf(currentStage) > index

          return (
            <div
              key={stage}
              className="rounded-[1.4rem] border border-ink-100 bg-white px-4 py-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    isCompleted
                      ? 'bg-emerald-50 text-emerald-600'
                      : isActive
                        ? 'bg-clinical-50 text-clinical-700'
                        : 'bg-ink-100 text-ink-400'
                  }`}
                >
                  <Radar className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm font-semibold text-ink-900">{stage}</p>
                    {isActive ? (
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={currentStage}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          className="text-xs font-semibold uppercase tracking-[0.22em] text-clinical-600"
                        >
                          active
                        </motion.span>
                      </AnimatePresence>
                    ) : (
                      <span className="text-xs font-medium text-ink-400">
                        {isCompleted ? 'complete' : 'queued'}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: isCompleted ? '100%' : isActive ? '72%' : '24%',
                      }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        isCompleted
                          ? 'bg-emerald-500'
                          : isActive
                            ? 'bg-clinical-700'
                            : 'bg-ink-200'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
