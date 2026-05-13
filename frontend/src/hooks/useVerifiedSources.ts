import { useEffect, useState } from 'react'
import type { VerifiedSourceEntry } from '../types/app'
import { mockApi } from '../services/mockApi'

export function useVerifiedSources() {
  const [sources, setSources] = useState<VerifiedSourceEntry[]>([])

  useEffect(() => {
    let cancelled = false

    mockApi.getVerifiedSources().then((next) => {
      if (!cancelled) {
        setSources(next)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  return sources
}
