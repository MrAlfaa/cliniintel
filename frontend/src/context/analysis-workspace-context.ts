import { createContext } from 'react'
import type { AnalysisMode, AnalysisResult, AnalysisSource, ChatMessage, ChatSessionSummary } from '../types/app'

export type VoiceState = 'idle' | 'listening' | 'unsupported' | 'error'

export interface AnalysisWorkspaceContextValue {
  sessions: ChatSessionSummary[]
  currentSessionId: string | null
  currentSessionTitle: string | null
  messages: ChatMessage[]
  selectedAssistantMessageId: string | null
  selectedResult: AnalysisResult | null
  currentInput: string
  claimDraft: string
  urlDraft: string
  mode: AnalysisMode
  isAnalyzing: boolean
  processingStage: string
  examplePrompts: string[]
  selectedSource: AnalysisSource | null
  isEvidenceOpen: boolean
  toastMessage: string | null
  analysisModeStatus: 'live' | 'demo' | null
  analysisModeMessage: string | null
  validationNotice: {
    title: string
    message: string
  } | null
  voiceState: VoiceState
  voiceError: string | null
  isSessionLoading: boolean
  setMode: (mode: AnalysisMode) => void
  setCurrentInput: (value: string) => void
  setInputForMode: (mode: AnalysisMode, value: string) => void
  runAnalysis: (input?: string) => Promise<void>
  selectSession: (sessionId: string) => Promise<void>
  createNewChat: () => Promise<void>
  deleteSession: (sessionId: string) => Promise<void>
  selectAssistantMessage: (messageId: string) => void
  openSourceDetail: (source: AnalysisSource) => void
  closeSourceDetail: () => void
  openEvidencePanel: () => void
  closeEvidencePanel: () => void
  exportSummary: () => void
  saveReport: () => void
  startVoiceInput: () => void
  stopVoiceInput: () => void
}

export const AnalysisWorkspaceContext = createContext<AnalysisWorkspaceContextValue | undefined>(undefined)
