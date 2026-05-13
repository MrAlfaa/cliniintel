import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, ExternalLink, FileText, PanelRightOpen, Search } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { AnalysisDrawer } from '../components/AnalysisDrawer'
import { AnalysisThread } from '../components/AnalysisThread'
import { ClaimInputCard } from '../components/ClaimInputCard'
import { ConfidenceMeter } from '../components/ConfidenceMeter'
import { SourceCard } from '../components/SourceCard'
import { ToastMessage } from '../components/ToastMessage'
import { VerdictCard } from '../components/VerdictCard'
import { useAnalysisWorkspace } from '../hooks/useAnalysisWorkspace'
import { verdictLabel } from '../utils/app'

function ExternalSourceAction({
  label,
  href,
}: {
  label?: string
  href?: string
}) {
  if (!label || !href) {
    return null
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="focus-ring inline-flex items-center gap-2 rounded-full bg-clinical-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-clinical-900"
    >
      {label}
      <ExternalLink className="h-4 w-4" />
    </a>
  )
}

export function AnalysisPage() {
  const {
    messages,
    selectedResult,
    selectedSource,
    currentInput,
    mode,
    isAnalyzing,
    processingStage,
    examplePrompts,
    isEvidenceOpen,
    toastMessage,
    analysisModeStatus,
    analysisModeMessage,
    validationNotice,
    voiceState,
    voiceError,
    isSessionLoading,
    setMode,
    setCurrentInput,
    runAnalysis,
    selectAssistantMessage,
    selectedAssistantMessageId,
    openSourceDetail,
    closeSourceDetail,
    openEvidencePanel,
    closeEvidencePanel,
    exportSummary,
    saveReport,
    startVoiceInput,
    stopVoiceInput,
  } = useAnalysisWorkspace()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const claim = searchParams.get('claim')
    const url = searchParams.get('url')

    if (claim) {
      setMode('claim')
      setCurrentInput(claim)
      return
    }

    if (url) {
      setMode('url')
      setCurrentInput(url)
    }
  }, [searchParams, setCurrentInput, setMode])

  useEffect(() => {
    closeSourceDetail()
    closeEvidencePanel()
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [closeEvidencePanel, closeSourceDetail, location.key])

  const hasMessages = messages.length > 0
  const isListeningView = voiceState === 'listening' && !hasMessages

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
        <section className="flex min-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[2rem] border border-ink-150 bg-white">
          <div className="px-6 pb-4 pt-5 sm:px-7">
            <p className="text-sm font-semibold text-clinical-700">Chat analysis workspace</p>
            <div className="mt-4 h-px bg-ink-100" />
          </div>

          <div className="flex min-h-0 flex-1 flex-col px-6 pb-6 sm:px-7">
            <AnimatePresence mode="popLayout">
              {analysisModeStatus ? (
                <motion.div
                  key={`mode-${analysisModeStatus}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className={`mb-5 rounded-[1.35rem] border px-4 py-3 ${
                    analysisModeStatus === 'live'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                >
                  <p className="text-sm font-semibold">
                    {analysisModeStatus === 'live' ? 'Live analysis mode' : 'Offline demo mode'}
                  </p>
                  {analysisModeMessage ? <p className="mt-1 text-sm leading-6">{analysisModeMessage}</p> : null}
                </motion.div>
              ) : null}
            </AnimatePresence>

            <AnimatePresence mode="popLayout">
              {validationNotice ? (
                <motion.div
                  key={validationNotice.title}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-5 rounded-[1.35rem] border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950"
                >
                  <p className="text-sm font-semibold">{validationNotice.title}</p>
                  <p className="mt-1 text-sm leading-6">{validationNotice.message}</p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {isSessionLoading ? (
              <div className="flex flex-1 items-center justify-center rounded-[1.75rem] border border-dashed border-ink-200 bg-[#f8fbfc] px-6 py-12 text-sm text-ink-500">
                Loading saved chat sessions...
              </div>
            ) : isListeningView ? (
              <div className="flex flex-1 flex-col">
                <div className="px-1 pt-4">
                  <h1 className="font-display text-[2.45rem] font-bold tracking-tight text-ink-950">
                    Listening for claim input...
                  </h1>
                  <p className="mt-3 max-w-2xl text-lg leading-8 text-ink-500">
                    Voice input is available only in claim mode and inserts recognized text into the composer.
                  </p>
                </div>

                <div className="mt-8 max-w-[760px] rounded-[1.7rem] border border-clinical-200 bg-clinical-50 px-5 py-5">
                  <p className="text-sm font-semibold text-clinical-800">Recognized text</p>
                  <p className="mt-4 text-[2rem] leading-tight tracking-tight text-ink-900">
                    {currentInput || 'Listening...'}
                  </p>
                  <div className="mt-5 flex items-end gap-3">
                    {[32, 44, 36, 54, 42, 58].map((height, index) => (
                      <span
                        key={`voice-bar-${index}`}
                        className="w-3 rounded-full bg-clinical-300"
                        style={{ height }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={stopVoiceInput}
                    className="focus-ring mt-5 text-sm font-semibold text-rose-600 transition hover:text-rose-700"
                  >
                    Stop listening
                  </button>
                </div>

                <div className="mt-auto pt-8">
                  <ClaimInputCard
                    value={currentInput}
                    mode={mode}
                    prompts={examplePrompts}
                    voiceState={voiceState}
                    voiceError={voiceError}
                    disabled={isAnalyzing}
                    onModeChange={setMode}
                    onValueChange={setCurrentInput}
                    onAnalyze={() => void runAnalysis()}
                    onPromptSelect={(prompt) => setCurrentInput(prompt)}
                    onVoiceStart={startVoiceInput}
                    onVoiceStop={stopVoiceInput}
                  />
                </div>
              </div>
            ) : !hasMessages ? (
              <div className="flex flex-1 flex-col">
                <div className="px-1 pt-4">
                  <h1 className="font-display text-[2.75rem] font-bold tracking-tight text-ink-950">
                    Start a new verification conversation
                  </h1>
                  <p className="mt-4 max-w-3xl text-lg leading-8 text-ink-500">
                    Users can paste a health claim or a medical article URL. The first message creates the session and
                    the assistant response becomes the evidence anchor.
                  </p>
                </div>

                <div className="mt-8 max-w-[760px]">
                  <ClaimInputCard
                    value={currentInput}
                    mode={mode}
                    prompts={examplePrompts}
                    voiceState={voiceState}
                    voiceError={voiceError}
                    disabled={isAnalyzing}
                    onModeChange={setMode}
                    onValueChange={setCurrentInput}
                    onAnalyze={() => void runAnalysis()}
                    onPromptSelect={(prompt) => setCurrentInput(prompt)}
                    onVoiceStart={startVoiceInput}
                    onVoiceStop={stopVoiceInput}
                  />
                </div>

                <div className="mt-10 px-1">
                  <p className="text-[1.85rem] font-semibold tracking-tight text-ink-800">No messages yet</p>
                  <p className="mt-2 text-base leading-7 text-ink-400">
                    The center thread stays mostly empty until the first user message is sent.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  <AnalysisThread
                    items={messages}
                    selectedAssistantMessageId={selectedAssistantMessageId}
                    isAnalyzing={isAnalyzing}
                    processingStage={processingStage}
                    onSelectAssistantMessage={selectAssistantMessage}
                  />
                </div>

                <div className="mt-6 xl:hidden">
                  <button
                    type="button"
                    onClick={openEvidencePanel}
                    disabled={!selectedResult}
                    className="focus-ring inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-clinical-200 hover:text-clinical-900 disabled:cursor-not-allowed disabled:text-ink-300"
                  >
                    <PanelRightOpen className="h-4 w-4" />
                    Open evidence inspector
                  </button>
                </div>

                <div className="mt-6">
                  <ClaimInputCard
                    value={currentInput}
                    mode={mode}
                    prompts={examplePrompts}
                    voiceState={voiceState}
                    voiceError={voiceError}
                    disabled={isAnalyzing}
                    onModeChange={setMode}
                    onValueChange={setCurrentInput}
                    onAnalyze={() => void runAnalysis()}
                    onPromptSelect={(prompt) => setCurrentInput(prompt)}
                    onVoiceStart={startVoiceInput}
                    onVoiceStop={stopVoiceInput}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="hidden rounded-[2rem] border border-ink-150 bg-[#f8fbfc] px-4 py-5 xl:flex xl:min-h-[calc(100vh-2rem)] xl:flex-col">
          <p className="text-sm font-semibold text-clinical-700">Evidence inspector</p>
          <div className="mt-4 h-px bg-ink-100" />

          {!selectedResult ? (
            <div className="flex flex-1 flex-col px-1 pt-8">
              <h2 className="font-display text-[2rem] font-semibold tracking-tight text-ink-900">
                Inspector stays contextual
              </h2>
              <p className="mt-3 text-base leading-7 text-ink-500">
                Evidence becomes active only when an assistant message is selected.
              </p>
            </div>
          ) : (
            <div className="mt-6 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
              <VerdictCard verdict={selectedResult.verdict} rationale={selectedResult.summary} />

              <ConfidenceMeter value={selectedResult.confidence} />

              <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
                <p className="text-xs font-semibold text-ink-400">Model details</p>
                <p className="mt-2 text-[1.7rem] font-semibold tracking-tight text-ink-950">
                  Raw classifier signal {selectedResult.rawModelConfidence ?? selectedResult.confidence}%
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-500">
                  {selectedResult.calibrationAdjusted
                    ? selectedResult.calibrationNote ?? 'Calibrated trusted evidence adjusted the final verdict.'
                    : 'Final verdict currently matches the raw classifier signal.'}
                </p>
              </section>

              <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
                <p className="text-xs font-semibold text-ink-400">Sources consulted</p>
                <div className="mt-3 grid gap-3">
                  {selectedResult.sources.length > 0 ? (
                    selectedResult.sources.slice(0, 3).map((source) => (
                      <SourceCard key={source.id} source={source} onOpen={openSourceDetail} />
                    ))
                  ) : (
                    <p className="text-sm leading-6 text-ink-500">No exact trusted records were returned for this response.</p>
                  )}
                </div>
              </section>

              <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
                <p className="text-xs font-semibold text-ink-400">Message-level behavior</p>
                <p className="mt-3 text-sm leading-6 text-ink-500">
                  Selecting a different assistant response refreshes this inspector.
                </p>
              </section>

              <div className="grid gap-2 pt-1">
                <button
                  type="button"
                  onClick={saveReport}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-clinical-200 hover:text-clinical-900"
                >
                  <FileText className="h-4 w-4" />
                  Save report
                </button>
                <button
                  type="button"
                  onClick={exportSummary}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-clinical-200 hover:text-clinical-900"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Export summary
                </button>
                <button
                  type="button"
                  onClick={openEvidencePanel}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-clinical-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-clinical-900"
                >
                  <Search className="h-4 w-4" />
                  View full evidence
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      <AnalysisDrawer
        open={Boolean(selectedSource)}
        title={selectedSource?.detailTitle ?? selectedSource?.name ?? 'Source detail'}
        description={
          selectedSource
            ? `${selectedSource.name} - ${selectedSource.evidenceType}`
            : undefined
        }
        onClose={closeSourceDetail}
      >
        {selectedSource ? (
          <div className="grid gap-5">
            <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Trust score</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-ink-950">
                {selectedSource.trustScore}/100
              </p>
            </section>

            <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Evidence snippet</p>
              <p className="mt-3 text-base leading-8 text-ink-700">{selectedSource.snippet}</p>
            </section>

            <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">ClinicalIntel note</p>
              <p className="mt-3 text-base leading-8 text-ink-700">
                {selectedSource.detailBody ?? 'No additional detail is available for this source.'}
              </p>
            </section>

            <ExternalSourceAction
              label={selectedSource.externalLabel}
              href={selectedSource.recordUrl ?? selectedSource.searchUrl}
            />
          </div>
        ) : null}
      </AnalysisDrawer>

      <AnalysisDrawer
        open={isEvidenceOpen}
        title={selectedResult ? `${verdictLabel(selectedResult.verdict)} evidence` : 'Evidence inspector'}
        description={selectedResult?.evidenceSummary}
        onClose={closeEvidencePanel}
      >
        {selectedResult ? (
          <div className="grid gap-5">
            <VerdictCard verdict={selectedResult.verdict} rationale={selectedResult.summary} />
            <ConfidenceMeter value={selectedResult.confidence} />

            <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">How ClinicalIntel verified this</p>
              <p className="mt-3 text-base leading-8 text-ink-700">{selectedResult.keyFinding}</p>
            </section>

            <section className="rounded-[1.35rem] border border-ink-150 bg-white px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Trusted sources consulted</p>
              <div className="mt-4 grid gap-3">
                {selectedResult.sources.length > 0 ? (
                  selectedResult.sources.map((source) => (
                    <SourceCard key={source.id} source={source} onOpen={openSourceDetail} />
                  ))
                ) : (
                  <p className="text-sm leading-6 text-ink-500">No trusted evidence records were returned for this response.</p>
                )}
              </div>
            </section>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={saveReport}
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700 transition hover:border-clinical-200 hover:text-clinical-900"
              >
                <FileText className="h-4 w-4" />
                Save report
              </button>
              <button
                type="button"
                onClick={exportSummary}
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-clinical-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-clinical-900"
              >
                <ArrowUpRight className="h-4 w-4" />
                Export summary
              </button>
            </div>
          </div>
        ) : null}
      </AnalysisDrawer>

      <ToastMessage message={toastMessage} />
    </>
  )
}

