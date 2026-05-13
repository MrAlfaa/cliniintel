import { ArrowUpRight, Link2, MessageSquareText, Mic, MicOff } from 'lucide-react'
import type { AnalysisMode } from '../types/app'
import { cn } from '../utils/app'

interface ClaimInputCardProps {
  value: string
  mode: AnalysisMode
  prompts: string[]
  voiceState: 'idle' | 'listening' | 'unsupported' | 'error'
  voiceError: string | null
  disabled?: boolean
  onModeChange: (mode: AnalysisMode) => void
  onValueChange: (value: string) => void
  onAnalyze: () => void
  onPromptSelect: (prompt: string) => void
  onVoiceStart: () => void
  onVoiceStop: () => void
}

export function ClaimInputCard({
  value,
  mode,
  prompts,
  voiceState,
  voiceError,
  disabled = false,
  onModeChange,
  onValueChange,
  onAnalyze,
  onPromptSelect,
  onVoiceStart,
  onVoiceStop,
}: ClaimInputCardProps) {
  const isInvalidUrl = mode === 'url' && value.trim().length > 0 && !/^https?:\/\/\S+/i.test(value.trim())
  const isListening = voiceState === 'listening'
  const canUseVoice = mode === 'claim' && voiceState !== 'unsupported'

  return (
    <section className="rounded-[1.85rem] border border-ink-150 bg-[#f8fbfc] px-5 py-5">
      <div className="inline-flex items-center gap-3">
        {[
          { value: 'claim' as const, label: 'Claim mode', icon: MessageSquareText },
          { value: 'url' as const, label: 'URL mode', icon: Link2 },
        ].map(({ value: nextMode, label, icon: Icon }) => (
          <button
            key={nextMode}
            type="button"
            onClick={() => onModeChange(nextMode)}
            className={cn(
              'focus-ring inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition',
              nextMode === mode
                ? 'border-clinical-200 bg-clinical-50 text-clinical-900'
                : 'border-ink-200 bg-white text-ink-500 hover:text-ink-900',
            )}
            aria-pressed={nextMode === mode}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <p className="text-xs font-semibold text-ink-400">Composer</p>
        <div className="mt-3 flex items-center gap-3 rounded-[1.45rem] border border-ink-200 bg-white px-5 py-4">
          <textarea
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            placeholder={
              mode === 'claim'
                ? 'Paste a health claim to verify...'
                : 'Paste a medical article URL for evidence review...'
            }
            rows={2}
            className="focus-ring min-h-[44px] flex-1 resize-none border-0 bg-transparent p-0 text-[1.05rem] leading-7 text-ink-950 placeholder:text-ink-400"
          />

          {mode === 'claim' ? (
            <button
              type="button"
              onClick={isListening ? onVoiceStop : onVoiceStart}
              disabled={!canUseVoice}
              className={cn(
                'focus-ring inline-flex h-[52px] min-w-[52px] items-center justify-center rounded-full border px-4 text-sm font-semibold transition',
                !canUseVoice
                  ? 'cursor-not-allowed border-ink-100 bg-ink-50 text-ink-300'
                  : isListening
                    ? 'border-clinical-200 bg-clinical-50 text-clinical-800'
                    : 'border-ink-200 bg-ink-50 text-ink-600 hover:border-clinical-200 hover:text-clinical-800',
              )}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span className="ml-1.5 hidden sm:inline">Mic</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onAnalyze}
            disabled={disabled || value.trim().length === 0 || isInvalidUrl}
            className="focus-ring inline-flex h-[52px] items-center justify-center rounded-full bg-clinical-950 px-5 text-sm font-semibold text-white transition hover:bg-clinical-900 disabled:cursor-not-allowed disabled:bg-ink-300"
            aria-label="Run verification"
          >
            <span>Send</span>
            <ArrowUpRight className="ml-1.5 h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-400">
        <span className="mr-1">Manual examples:</span>
        {prompts.slice(0, 4).map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPromptSelect(prompt)}
            className="focus-ring rounded-full border border-transparent px-2 py-1 text-left font-medium text-clinical-700 transition hover:border-clinical-150 hover:bg-clinical-50"
          >
            {prompt}
          </button>
        ))}
        {voiceState === 'listening' ? (
          <span className="font-semibold text-clinical-800">Listening for claim input...</span>
        ) : null}
        {voiceError ? <span className="font-semibold text-rose-600">{voiceError}</span> : null}
        {isInvalidUrl ? (
          <span className="font-semibold text-rose-600">URL mode requires a full http:// or https:// URL.</span>
        ) : null}
      </div>
    </section>
  )
}
