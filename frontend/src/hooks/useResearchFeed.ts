import { useEffect, useState } from 'react'
import type { FeedEntry } from '../types/app'
import { mockApi } from '../services/mockApi'
import { getResearchFeedFromBackend } from '../services/workspaceApi'

export function useResearchFeed() {
  const [entries, setEntries] = useState<FeedEntry[]>([])
  const [source, setSource] = useState<'backend' | 'sample'>('sample')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function loadFeed() {
      setIsLoading(true)
      try {
        const backendEntries = await getResearchFeedFromBackend()
        if (!cancelled && backendEntries.length > 0) {
          setEntries(backendEntries)
          setSource('backend')
          return
        }
      } catch {
        // Fall back to curated sample feed when the backend is unavailable.
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }

      const sampleEntries = await mockApi.getResearchFeed()
      if (!cancelled) {
        setEntries(sampleEntries)
        setSource('sample')
      }
    }

    void loadFeed()

    return () => {
      cancelled = true
    }
  }, [])

  return { entries, source, isLoading }
}
