import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import { Topbar } from '../components/Topbar'
import { AnalysisWorkspaceProvider } from '../context/AnalysisWorkspaceProvider'
import { useAnalysisWorkspace } from '../hooks/useAnalysisWorkspace'
import { cn } from '../utils/app'

const sidebarCollapsedKey = 'clinicalintel.sidebarCollapsed'

function initialCollapsedState() {
  return window.localStorage.getItem(sidebarCollapsedKey) === 'true'
}

export function AppLayout() {
  return (
    <AnalysisWorkspaceProvider>
      <AppShell />
    </AnalysisWorkspaceProvider>
  )
}

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialCollapsedState)
  const { sessions, currentSessionId, createNewChat, selectSession, deleteSession } = useAnalysisWorkspace()
  const location = useLocation()
  const navigate = useNavigate()
  const isAnalysisRoute = location.pathname === '/app/analysis'

  useEffect(() => {
    if (isAnalysisRoute) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [isAnalysisRoute, location.key])

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current
      window.localStorage.setItem(sidebarCollapsedKey, String(next))
      return next
    })
  }

  async function handleNewChat() {
    await createNewChat()
    navigate('/app/analysis')
    setSidebarOpen(false)
  }

  async function handleSelectSession(sessionId: string) {
    navigate('/app/analysis')
    await selectSession(sessionId)
    setSidebarOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#f5f8fa]">
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        onToggle={toggleSidebar}
        onNewChat={() => {
          void handleNewChat()
        }}
        onSelectSession={(sessionId) => {
          void handleSelectSession(sessionId)
        }}
        onDeleteSession={(sessionId) => {
          void deleteSession(sessionId)
        }}
        onNavigate={() => setSidebarOpen(false)}
      />
      <div className={cn('transition-[padding] duration-300', sidebarCollapsed ? 'lg:pl-[84px]' : 'lg:pl-[286px]')}>
        {isAnalysisRoute ? null : <Topbar onMenuClick={() => setSidebarOpen(true)} />}
        <main
          className={cn(
            'mx-auto w-full px-4 sm:px-6',
            isAnalysisRoute ? 'max-w-none py-4' : 'max-w-[1720px] py-6',
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
