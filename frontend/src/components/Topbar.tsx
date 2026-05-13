import { Bell, LogOut, Menu, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/useAuth'
import { useAnalysisWorkspace } from '../hooks/useAnalysisWorkspace'

interface TopbarProps {
  onMenuClick: () => void
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const { currentUser, logout } = useAuth()
  const { currentSessionTitle } = useAnalysisWorkspace()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!profileMenuOpen) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false)
      }
    }

    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [profileMenuOpen])

  return (
    <header className="sticky top-0 z-10 border-b border-white/60 bg-[#f5f8fa]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1720px] items-center gap-4 px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onMenuClick}
          className="focus-ring inline-flex rounded-full border border-white/80 bg-white/80 p-2.5 text-ink-600 shadow-sm lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-ink-400">Clinical verification workspace</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink-950">
              ClinicalIntel
            </h1>
            <span className="rounded-full border border-clinical-100 bg-clinical-50 px-3 py-1 text-xs font-semibold text-clinical-700">
              Analysis-first
            </span>
            {currentSessionTitle ? (
              <span className="truncate rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-semibold text-ink-500">
                {currentSessionTitle}
              </span>
            ) : null}
          </div>
        </div>

        <div className="hidden min-w-[320px] flex-1 items-center justify-end lg:flex">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              aria-label="Search workspace"
              placeholder="Search claims, reports, or evidence sources"
              className="focus-ring w-full rounded-full border border-white/80 bg-white/80 py-3 pl-11 pr-4 text-sm text-ink-700 shadow-sm placeholder:text-ink-400"
            />
          </div>
        </div>

        <button
          type="button"
          className="focus-ring hidden rounded-full border border-white/80 bg-white/80 p-3 text-ink-500 shadow-sm sm:inline-flex"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>

        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((current) => !current)}
            className="focus-ring flex items-center gap-3 rounded-full border border-white/80 bg-white/85 px-3 py-2 text-left shadow-sm"
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            aria-label="Open profile menu"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-clinical-900 text-sm font-semibold text-white">
              {currentUser?.initials ?? 'CI'}
            </div>
            <div className="hidden min-w-0 sm:block">
              <div className="truncate text-sm font-semibold text-ink-900">{currentUser?.name ?? 'Analyst'}</div>
              <div className="truncate text-xs text-ink-500">{currentUser?.role ?? 'Clinical reviewer'}</div>
            </div>
          </button>

          {profileMenuOpen ? (
            <div
              className="absolute right-0 top-[calc(100%+0.75rem)] z-20 w-[280px] rounded-[1.5rem] border border-ink-150 bg-white p-3 shadow-panel"
              role="menu"
              aria-label="Profile actions"
            >
              <div className="rounded-[1.15rem] bg-[#f8fbfc] px-4 py-3">
                <div className="text-sm font-semibold text-ink-900">{currentUser?.name ?? 'Analyst'}</div>
                <div className="mt-1 text-xs text-ink-500">
                  {currentUser?.institution ?? 'ClinicalIntel'} - {currentUser?.role ?? 'Clinical reviewer'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false)
                  void logout()
                }}
                className="focus-ring mt-3 inline-flex w-full items-center justify-between rounded-[1.1rem] border border-ink-150 px-4 py-3 text-sm font-semibold text-ink-800 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                role="menuitem"
              >
                Logout
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}

