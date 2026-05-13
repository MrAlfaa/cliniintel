import type { AuthHighlight } from '../types/app'

export const authHighlights: AuthHighlight[] = [
  {
    id: 'verified-evidence',
    title: 'Verified evidence',
    description: 'WHO, CDC, PubMed, and evidence-aware calibration are shown after login.',
  },
  {
    id: 'session-history',
    title: 'Session history',
    description: 'Authenticated users return to their own saved chat sessions.',
  },
  {
    id: 'redirect-outcome',
    title: 'Redirect outcome',
    description: 'Successful signup returns to login, and successful login navigates to /app/analysis.',
  },
]
