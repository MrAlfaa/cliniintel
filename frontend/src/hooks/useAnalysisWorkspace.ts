import { useContext } from 'react'
import { AnalysisWorkspaceContext } from '../context/analysis-workspace-context'

export function useAnalysisWorkspace() {
  const context = useContext(AnalysisWorkspaceContext)

  if (!context) {
    throw new Error('useAnalysisWorkspace must be used within AnalysisWorkspaceProvider')
  }

  return context
}
