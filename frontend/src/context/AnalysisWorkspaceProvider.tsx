import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { analysisExamplePrompts } from '../data/analysis'
import { AnalysisWorkspaceContext, type VoiceState } from './analysis-workspace-context'
import { AnalysisApiError, analyzeWithBackend } from '../services/analysisApi'
import { deleteChatSession, getChatSessionDetail, listChatSessions } from '../services/chatApi'
import { mockApi } from '../services/mockApi'
import type { AnalysisMode, AnalysisResult, AnalysisSource, ChatMessage, ChatSessionSummary } from '../types/app'

type BrowserSpeechRecognition = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
}

type SpeechRecognitionEventLike = {
  results: ArrayLike<{
    0: {
      transcript: string
    }
  }>
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
}

const savedReportsKey = 'clinicalintel.savedReports'

const processingStages = [
  'Parsing claim language',
  'Checking retrieval cues',
  'Comparing against trusted sources',
  'Composing verdict and explanation',
]

function createExportPayload(result: AnalysisResult) {
  return [
    'ClinicalIntel verification summary',
    '',
    `Query: ${result.query}`,
    `Mode: ${result.mode}`,
    `Verdict: ${result.verdict}`,
    `Confidence: ${result.confidence}%`,
    `Model: ${result.model}`,
    `Inference status: ${result.inferenceStatus}`,
    '',
    'Assistant summary',
    result.summary,
    '',
    'Why this was flagged',
    result.verdictRationale,
    '',
    'How ClinicalIntel verified this',
    result.keyFinding,
    '',
    'Evidence summary',
    result.evidenceSummary,
    '',
    'Trusted sources',
    ...result.sources.map(
      (source) =>
        `- ${source.name} (${source.evidenceType}, ${source.trustScore}/100): ${source.snippet}`,
    ),
  ].join('\n')
}

function validationTitle(error: AnalysisApiError) {
  if (error.code === 'URL_NOT_ARTICLE') {
    return 'Paste a specific medical article URL'
  }
  if (error.code === 'EXTRACTION_TOO_WEAK') {
    return 'ClinicalIntel could not extract enough article text'
  }
  if (error.code === 'NON_MEDICAL_INPUT') {
    return 'ClinicalIntel only verifies medical claims and medical article URLs'
  }
  return 'ClinicalIntel could not verify this input'
}

function validationMessage(error: AnalysisApiError, mode: AnalysisMode) {
  if (error.code === 'URL_NOT_ARTICLE') {
    return `${error.message} Homepages, provider landing pages, and search pages do not contain one stable claim for verification.`
  }
  if (error.code === 'EXTRACTION_TOO_WEAK') {
    return `${error.message} The page may block extraction or contain too little readable article text.`
  }
  if (error.code === 'NON_MEDICAL_INPUT') {
    return error.message
  }
  if (mode === 'url') {
    return `${error.message} Use a direct medical article or guidance URL rather than a homepage.`
  }
  return error.message
}

function newestAssistantId(messages: ChatMessage[]) {
  return [...messages].reverse().find((message) => message.role === 'assistant')?.id ?? null
}

interface AnalysisWorkspaceProviderProps {
  children: ReactNode
}

export function AnalysisWorkspaceProvider({ children }: AnalysisWorkspaceProviderProps) {
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [selectedAssistantMessageId, setSelectedAssistantMessageId] = useState<string | null>(null)
  const [claimDraft, setClaimDraft] = useState('')
  const [urlDraft, setUrlDraft] = useState('')
  const [mode, setMode] = useState<AnalysisMode>('claim')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [processingStage, setProcessingStage] = useState(processingStages[0])
  const [selectedSource, setSelectedSource] = useState<AnalysisSource | null>(null)
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [analysisModeStatus, setAnalysisModeStatus] = useState<'live' | 'demo' | null>(null)
  const [analysisModeMessage, setAnalysisModeMessage] = useState<string | null>(null)
  const [validationNotice, setValidationNotice] = useState<{ title: string; message: string } | null>(null)
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [isSessionLoading, setIsSessionLoading] = useState(true)
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)
  const stageTimeoutsRef = useRef<number[]>([])

  const currentInput = mode === 'claim' ? claimDraft : urlDraft

  const selectedAssistantMessage = useMemo(
    () => messages.find((message) => message.id === selectedAssistantMessageId && message.role === 'assistant') ?? null,
    [messages, selectedAssistantMessageId],
  )

  const selectedResult = selectedAssistantMessage?.analysisResult ?? null

  const currentSessionTitle =
    sessions.find((session) => session.id === currentSessionId)?.title ??
    (currentSessionId ? 'Clinical review' : null)

  function clearStageTimers() {
    stageTimeoutsRef.current.forEach((timeout) => window.clearTimeout(timeout))
    stageTimeoutsRef.current = []
  }

  async function selectSession(sessionId: string, sessionListOverride?: ChatSessionSummary[]) {
    setIsSessionLoading(true)
    try {
      const detail = await getChatSessionDetail(sessionId)
      const lastUserMessage = [...detail.messages].reverse().find((message) => message.role === 'user')
      setMessages(detail.messages)
      setCurrentSessionId(detail.session.id)
      setSelectedAssistantMessageId(newestAssistantId(detail.messages))
      if (lastUserMessage?.inputType === 'url') {
        setMode('url')
        setUrlDraft(lastUserMessage.content)
      } else if (lastUserMessage?.inputType === 'claim') {
        setMode('claim')
        setClaimDraft(lastUserMessage.content)
      }
      setSelectedSource(null)
      setIsEvidenceOpen(false)
      setValidationNotice(null)
      setAnalysisModeStatus('live')
      setAnalysisModeMessage('Live analysis mode. Messages in this session are coming from the ClinicalIntel backend.')
      setSessions((current) => {
        const nextSessions = sessionListOverride ?? current
        const existingIndex = nextSessions.findIndex((item) => item.id === detail.session.id)
        if (existingIndex === -1) {
          return [detail.session, ...nextSessions]
        }

        const updated = [...nextSessions]
        updated[existingIndex] = detail.session
        return updated.toSorted((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      })
    } finally {
      setIsSessionLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      setIsSessionLoading(true)
      try {
        const nextSessions = await listChatSessions()
        if (cancelled) {
          return
        }
        setSessions(nextSessions)
        if (nextSessions[0]?.id) {
          await selectSession(nextSessions[0].id, nextSessions)
        } else {
          setMessages([])
          setCurrentSessionId(null)
          setSelectedAssistantMessageId(null)
          setIsSessionLoading(false)
        }
      } catch {
        if (!cancelled) {
          setSessions([])
          setMessages([])
          setCurrentSessionId(null)
          setSelectedAssistantMessageId(null)
          setIsSessionLoading(false)
        }
      }
    }

    void bootstrap()

    return () => {
      cancelled = true
      clearStageTimers()
      recognitionRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!toastMessage) {
      return
    }

    const timeout = window.setTimeout(() => setToastMessage(null), 2600)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function setCurrentInput(value: string) {
    if (mode === 'claim') {
      setClaimDraft(value)
      return
    }
    setUrlDraft(value)
  }

  function setInputForMode(nextMode: AnalysisMode, value: string) {
    if (nextMode === 'claim') {
      setClaimDraft(value)
      return
    }
    setUrlDraft(value)
  }

  async function createNewChat() {
    clearStageTimers()
    setCurrentSessionId(null)
    setMessages([])
    setSelectedAssistantMessageId(null)
    setClaimDraft('')
    setUrlDraft('')
    setMode('claim')
    setSelectedSource(null)
    setIsEvidenceOpen(false)
    setValidationNotice(null)
    setAnalysisModeStatus(null)
    setAnalysisModeMessage(null)
    setIsAnalyzing(false)
    setProcessingStage(processingStages[0])
  }

  async function deleteSession(sessionId: string) {
    await deleteChatSession(sessionId)
    const remaining = sessions.filter((session) => session.id !== sessionId)
    setSessions(remaining)
    if (currentSessionId === sessionId) {
      if (remaining[0]?.id) {
        await selectSession(remaining[0].id, remaining)
      } else {
        await createNewChat()
      }
    }
    setToastMessage('Session removed from your review history.')
  }

  async function runAnalysis(input = currentInput) {
    const trimmed = input.trim()
    if (!trimmed) {
      return
    }

    const clientMessageId = `client-${Date.now()}`
    const optimisticUserMessage: ChatMessage = {
      id: clientMessageId,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
      inputType: mode,
      analysisResult: null,
    }

    if (mode === 'claim') {
      setClaimDraft(trimmed)
    } else {
      setUrlDraft(trimmed)
    }

    clearStageTimers()
    setValidationNotice(null)
    setSelectedSource(null)
    setIsEvidenceOpen(false)
    setIsAnalyzing(true)
    setProcessingStage(processingStages[0])
    setMessages((current) => [...current, optimisticUserMessage])
    setAnalysisModeStatus(null)
    setAnalysisModeMessage(null)

    stageTimeoutsRef.current = processingStages.slice(1).map((stage, index) =>
      window.setTimeout(() => {
        startTransition(() => setProcessingStage(stage))
      }, (index + 1) * 500),
    )

    try {
      const execution = await analyzeWithBackend(trimmed, mode, {
        chatSessionId: currentSessionId,
        clientMessageId,
      })

      const assistantMessage: ChatMessage = {
        id: execution.assistantMessageId ?? `assistant-${Date.now()}`,
        role: 'assistant',
        content: execution.result.summary,
        createdAt: new Date().toISOString(),
        inputType: mode,
        analysisResult: execution.result,
      }

      startTransition(() => {
        setMessages((current) => [
          ...current.map((message) =>
            message.id === clientMessageId
              ? {
                  ...message,
                  id: execution.userMessageId ?? message.id,
                }
              : message,
          ),
          assistantMessage,
        ])
        setSelectedAssistantMessageId(assistantMessage.id)
        setCurrentSessionId(execution.chatSessionId ?? currentSessionId)
        setAnalysisModeStatus('live')
        setAnalysisModeMessage('Live analysis mode. Verdict, sources, and session history are backed by the ClinicalIntel API.')
        setIsAnalyzing(false)
      })

      const refreshedSessions = await listChatSessions()
      setSessions(refreshedSessions)
      if (execution.chatSessionId && !currentSessionId) {
        setCurrentSessionId(execution.chatSessionId)
      }
      return
    } catch (error) {
      if (error instanceof AnalysisApiError && error.status && error.status < 500) {
        clearStageTimers()
        setIsAnalyzing(false)
        setValidationNotice({
          title: validationTitle(error),
          message: validationMessage(error, mode),
        })
        setMessages((current) => current.filter((message) => message.id !== clientMessageId))
        setToastMessage(validationMessage(error, mode))
        return
      }

      try {
        const fallbackResult = await mockApi.analyzeInput(trimmed, mode)
        const assistantMessage: ChatMessage = {
          id: `offline-${Date.now()}`,
          role: 'assistant',
          content: fallbackResult.summary,
          createdAt: new Date().toISOString(),
          inputType: mode,
          analysisResult: fallbackResult,
        }

        setMessages((current) => [...current, assistantMessage])
        setSelectedAssistantMessageId(assistantMessage.id)
        setAnalysisModeStatus('demo')
        setAnalysisModeMessage(
          'ClinicalIntel could not reach the live backend. This response is from explicitly labeled offline demo data and is not persisted as a real session.',
        )
      } finally {
        clearStageTimers()
        setIsAnalyzing(false)
      }
    }
  }

  function selectAssistantMessage(messageId: string) {
    setSelectedAssistantMessageId(messageId)
    setSelectedSource(null)
  }

  const openSourceDetail = useCallback((source: AnalysisSource) => {
    setIsEvidenceOpen(false)
    setSelectedSource(source)
  }, [])

  const closeSourceDetail = useCallback(() => {
    setSelectedSource(null)
  }, [])

  const openEvidencePanel = useCallback(() => {
    setSelectedSource(null)
    setIsEvidenceOpen(true)
  }, [])

  const closeEvidencePanel = useCallback(() => {
    setIsEvidenceOpen(false)
  }, [])

  function exportSummary() {
    if (!selectedResult) {
      return
    }

    const exportPayload = createExportPayload(selectedResult)
    const blob = new Blob([exportPayload], { type: 'text/plain;charset=utf-8' })
    const objectUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = `clinicalintel-${selectedResult.id}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(objectUrl)
    setToastMessage('Summary exported for offline review.')
  }

  function saveReport() {
    if (!selectedResult) {
      return
    }

    const nextEntry = {
      id: selectedResult.id,
      query: selectedResult.query,
      verdict: selectedResult.verdict,
      confidence: selectedResult.confidence,
      savedAt: new Date().toISOString(),
    }

    const existingRaw = window.localStorage.getItem(savedReportsKey)
    const existing = existingRaw ? (JSON.parse(existingRaw) as typeof nextEntry[]) : []
    const deduped = [nextEntry, ...existing.filter((entry) => entry.id !== nextEntry.id)]

    window.localStorage.setItem(savedReportsKey, JSON.stringify(deduped))
    setToastMessage('Report saved locally to this workspace.')
  }

  function stopVoiceInput() {
    recognitionRef.current?.stop()
    setVoiceState('idle')
  }

  function startVoiceInput() {
    if (mode !== 'claim') {
      return
    }

    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceState('unsupported')
      setVoiceError('Voice input is not supported in this browser.')
      return
    }

    if (!recognitionRef.current) {
      const recognition = new Recognition()
      recognition.continuous = false
      recognition.interimResults = false
      recognition.lang = 'en-US'
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? '')
          .join(' ')
          .trim()

        if (transcript) {
          setClaimDraft((current) => (current ? `${current.trim()} ${transcript}`.trim() : transcript))
        }
        setVoiceState('idle')
      }
      recognition.onerror = (event) => {
        setVoiceState('error')
        setVoiceError(event.error ?? 'Voice input failed.')
      }
      recognition.onend = () => {
        setVoiceState((current) => (current === 'listening' ? 'idle' : current))
      }
      recognitionRef.current = recognition
    }

    setVoiceError(null)
    setVoiceState('listening')
    recognitionRef.current.start()
  }

  const value = {
    sessions,
    currentSessionId,
    currentSessionTitle,
    messages,
    selectedAssistantMessageId,
    selectedResult,
    currentInput,
    claimDraft,
    urlDraft,
    mode,
    isAnalyzing,
    processingStage,
    examplePrompts: analysisExamplePrompts,
    selectedSource,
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
    setInputForMode,
    runAnalysis,
    selectSession,
    createNewChat,
    deleteSession,
    selectAssistantMessage,
    openSourceDetail,
    closeSourceDetail,
    openEvidencePanel,
    closeEvidencePanel,
    exportSummary,
    saveReport,
    startVoiceInput,
    stopVoiceInput,
  }

  return <AnalysisWorkspaceContext.Provider value={value}>{children}</AnalysisWorkspaceContext.Provider>
}
