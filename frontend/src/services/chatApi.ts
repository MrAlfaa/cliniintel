import type { AnalysisMode, ChatMessage, ChatSessionSummary } from '../types/app'
import type { BackendAnalyzeResponse } from './analysisApi'
import { mapAnalyzeResponseToResult } from './analysisApi'
import { ApiError, requestJson } from './http'

type BackendSessionSummary = {
  id: string
  title: string
  updated_at: string
  message_count: number
  last_message_preview?: string | null
}

type BackendChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  input_type?: 'text' | 'url' | null
  analysis_snapshot?: BackendAnalyzeResponse | null
}

type BackendChatDetail = {
  session: BackendSessionSummary
  messages: BackendChatMessage[]
}

export class ChatApiError extends Error {
  status?: number
  code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ChatApiError'
    this.status = status
    this.code = code
  }
}

function toSessionSummary(payload: BackendSessionSummary): ChatSessionSummary {
  return {
    id: payload.id,
    title: payload.title,
    updatedAt: payload.updated_at,
    messageCount: payload.message_count,
    lastMessagePreview: payload.last_message_preview,
  }
}

function inputTypeToMode(inputType?: 'text' | 'url' | null): AnalysisMode | null {
  if (inputType === 'url') {
    return 'url'
  }
  if (inputType === 'text') {
    return 'claim'
  }
  return null
}

function resolveSubmittedInput(snapshot: BackendAnalyzeResponse, fallbackContent: string): string {
  return snapshot.input.url ?? snapshot.input.raw_text ?? snapshot.input.normalized_text ?? fallbackContent
}

function mapChatMessage(payload: BackendChatMessage): ChatMessage {
  const mode = inputTypeToMode(payload.input_type)

  return {
    id: payload.id,
    role: payload.role,
    content: payload.content,
    createdAt: payload.created_at,
    inputType: mode,
    analysisResult: payload.analysis_snapshot
      ? mapAnalyzeResponseToResult(
          payload.analysis_snapshot,
          resolveSubmittedInput(payload.analysis_snapshot, payload.content),
          inputTypeToMode(payload.analysis_snapshot.input.input_type) ?? 'claim',
        )
      : null,
  }
}

async function handleRequest<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await requestJson<T>(path, init)
  } catch (error) {
    if (error instanceof ApiError) {
      throw new ChatApiError(error.message, error.status, error.code)
    }

    throw error
  }
}

export async function listChatSessions(): Promise<ChatSessionSummary[]> {
  const payload = await handleRequest<BackendSessionSummary[]>('/api/chat/sessions')
  return payload.map(toSessionSummary)
}

export async function createChatSession(title?: string): Promise<ChatSessionSummary> {
  const payload = await handleRequest<BackendSessionSummary>('/api/chat/sessions', {
    method: 'POST',
    body: JSON.stringify({ title }),
  })

  return toSessionSummary(payload)
}

export async function getChatSessionDetail(
  sessionId: string,
): Promise<{ session: ChatSessionSummary; messages: ChatMessage[] }> {
  const payload = await handleRequest<BackendChatDetail>(`/api/chat/sessions/${encodeURIComponent(sessionId)}`)
  return {
    session: toSessionSummary(payload.session),
    messages: payload.messages.map(mapChatMessage),
  }
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  await handleRequest(`/api/chat/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
  })
}
