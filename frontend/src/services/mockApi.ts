import {
  analysisExamplePrompts,
  analysisHistory,
  createOfflineDemoFallbackResult,
  findExactDemoAnalysisResult,
} from '../data/analysis'
import { authHighlights } from '../data/auth'
import { researchFeedEntries } from '../data/feed'
import { reportMetrics, reportRows } from '../data/reports'
import { settingsSections } from '../data/settings'
import { verifiedSourceEntries } from '../data/sources'
import type { AnalysisMode, AnalysisResult } from '../types/app'
import type { User } from '../types/models'

const demoUser: User = {
  id: 'user-001',
  name: 'Dr. Aris Thorne',
  email: 'aris.thorne@clinicalintel.ai',
  institution: 'Clinical Intelligence Lab',
  role: 'Research Lead',
  initials: 'AT',
}

function delay<T>(value: T, time = 320): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), time)
  })
}

export const mockApi = {
  login(email: string) {
    return delay({ ...demoUser, email })
  },
  signUp(name: string, email: string, institution: string) {
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')

    return delay({
      ...demoUser,
      name,
      email,
      institution,
      initials: initials || 'CI',
    })
  },
  getAuthHighlights() {
    return delay(authHighlights)
  },
  getAnalysisBootstrap() {
    return delay({
      examplePrompts: analysisExamplePrompts,
      history: analysisHistory,
    })
  },
  analyzeInput(input: string, mode: AnalysisMode): Promise<AnalysisResult> {
    const exact = findExactDemoAnalysisResult(input, mode)
    return delay(exact ?? createOfflineDemoFallbackResult(input, mode), 600)
  },
  getResearchFeed() {
    return delay(researchFeedEntries)
  },
  getVerifiedSources() {
    return delay(verifiedSourceEntries)
  },
  getReports() {
    return delay({
      metrics: reportMetrics,
      rows: reportRows,
    })
  },
  getSettingsSections() {
    return delay(settingsSections)
  },
}
