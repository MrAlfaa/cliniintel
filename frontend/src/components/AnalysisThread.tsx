import { motion } from 'framer-motion'
import { FileSearch2 } from 'lucide-react'
import type { ChatMessage } from '../types/app'
import { verdictLabel } from '../utils/app'

interface AnalysisThreadProps {
  items: ChatMessage[]
  selectedAssistantMessageId: string | null
  isAnalyzing: boolean
  processingStage: string
  onSelectAssistantMessage: (messageId: string) => void
}

export function AnalysisThread({
  items,
  selectedAssistantMessageId,
  isAnalyzing,
  processingStage,
  onSelectAssistantMessage,
}: AnalysisThreadProps) {
  return (
    <div className="grid gap-5">
      {items.map((item) => {
        if (item.role === 'user') {
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto w-full max-w-[640px] rounded-[1.65rem] border border-clinical-200 bg-clinical-50 px-5 py-4 text-ink-900"
            >
              <p className="text-sm font-semibold text-ink-800">User claim</p>
              <p className="mt-3 whitespace-pre-line text-[1.02rem] leading-8 text-ink-700">{item.content}</p>
            </motion.article>
          )
        }

        const result = item.analysisResult
        const isSelected = item.id === selectedAssistantMessageId

        return (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto w-full max-w-[900px] rounded-[1.8rem] border border-clinical-200 bg-white"
          >
            <button
              type="button"
              onClick={() => onSelectAssistantMessage(item.id)}
              className="focus-ring block w-full rounded-[1.85rem] text-left"
            >
              <div className="px-5 py-5 sm:px-6">
                <p className="text-sm font-semibold text-clinical-900">
                  Assistant response {result ? `- ${verdictLabel(result.verdict)}` : ''}
                </p>
                <div className="mt-4 grid gap-6 text-[1.02rem] leading-8 text-ink-700">
                  <p>Assistant summary: {result?.summary ?? item.content}</p>
                  {result ? <p>Why this was flagged: {result.verdictRationale}</p> : null}
                  {result ? <p>How ClinicalIntel verified this: {result.keyFinding}</p> : null}
                  {result ? (
                    <p>
                      Sources consulted:{' '}
                      {result.sources.length > 0
                        ? result.sources.map((source) => source.name).join(', ')
                        : 'No trusted sources returned.'}
                    </p>
                  ) : null}
                </div>
                {result ? <p className="mt-4 text-sm text-ink-500">{result.lastUpdated}</p> : null}
                {isSelected ? (
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-clinical-700">
                    Evidence inspector is focused on this response
                  </p>
                ) : null}
              </div>
            </button>
          </motion.article>
        )
      })}

      {isAnalyzing ? (
        <motion.article
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-[900px] rounded-[1.8rem] border border-clinical-200 bg-clinical-50 px-5 py-5"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-clinical-800">
              <FileSearch2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-950">ClinicalIntel is verifying this input</p>
              <p className="mt-2 text-sm leading-6 text-ink-600">
                Working through the verification pipeline before the assistant response is added to the session.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                  <motion.div
                    initial={{ width: '20%' }}
                    animate={{ width: '78%' }}
                    transition={{ duration: 1.1, repeat: Infinity, repeatType: 'reverse' }}
                    className="h-full rounded-full bg-clinical-800"
                  />
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-clinical-700">
                  {processingStage}
                </span>
              </div>
            </div>
          </div>
        </motion.article>
      ) : null}
    </div>
  )
}
