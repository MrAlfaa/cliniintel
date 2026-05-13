import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'

interface ToastMessageProps {
  message: string | null
}

export function ToastMessage({ message }: ToastMessageProps) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-full border border-clinical-200 bg-white px-4 py-3 text-sm font-medium text-ink-900 shadow-panel"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="h-4 w-4 text-clinical-700" />
          <span>{message}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
