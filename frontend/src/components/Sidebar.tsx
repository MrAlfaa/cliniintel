import {
  BookOpenText,
  FileText,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { ChatSessionSummary } from '../types/app'
import { cn } from '../utils/app'

const navItems = [
  { label: 'Research Feed', to: '/app/feed', icon: BookOpenText },
  { label: 'Verified Sources', to: '/app/sources', icon: ShieldCheck },
  { label: 'Reports', to: '/app/reports', icon: FileText },
  { label: 'Settings', to: '/app/settings', icon: Settings },
]

interface SidebarProps {
  open: boolean
  collapsed: boolean
  sessions: ChatSessionSummary[]
  currentSessionId: string | null
  onOpen: () => void
  onClose: () => void
  onToggle: () => void
  onNewChat: () => void
  onSelectSession: (sessionId: string) => void
  onDeleteSession: (sessionId: string) => void
  onNavigate?: () => void
}

function formatSessionTime(value: string) {
  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) {
    return 'Recent'
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
  }).format(parsed)
}

function navAriaLabel(label: string) {
  return `Open ${label}`
}

export function Sidebar({
  open,
  collapsed,
  sessions,
  currentSessionId,
  onOpen,
  onClose,
  onToggle,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onNavigate,
}: SidebarProps) {
  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-ink-950/30 backdrop-blur-sm transition lg:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/70 bg-white/90 py-6 shadow-panel backdrop-blur-xl transition-all duration-300 lg:translate-x-0',
          collapsed ? 'lg:w-[84px] lg:px-4' : 'w-[286px] px-5',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className={cn('mb-7 flex items-start justify-between', collapsed && 'lg:justify-center')}>
          <div className={cn(collapsed && 'lg:hidden')}>
            <div className="font-display text-xl font-extrabold tracking-tight text-clinical-900">
              ClinicalIntel
            </div>
            <p className="mt-1 max-w-[16rem] text-sm leading-6 text-ink-500">
              AI verification chat
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="focus-ring hidden rounded-full border border-ink-200 bg-white p-2 text-ink-500 lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-full border border-ink-200 bg-white p-2 text-ink-500 lg:hidden"
            aria-label="Close sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          title={collapsed ? 'New chat' : undefined}
          className={cn(
            'focus-ring mb-6 inline-flex items-center rounded-full bg-clinical-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-clinical-900',
            collapsed ? 'lg:justify-center lg:px-0' : 'gap-3',
          )}
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span className={cn(collapsed && 'lg:hidden')}>+ New chat</span>
        </button>

        <div className={cn('mb-6 min-h-0', collapsed && 'lg:hidden')}>
          <p className="mb-3 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400">Sessions</p>
          <div className="grid max-h-[240px] gap-2 overflow-y-auto pr-1">
            {sessions.length > 0 ? (
              sessions.slice(0, 8).map((session) => {
                const isActive = session.id === currentSessionId
                return (
                  <div
                    key={session.id}
                    className={cn(
                      'group flex items-center gap-2 rounded-[1.15rem] border px-3 py-3 transition',
                      isActive
                        ? 'border-clinical-200 bg-clinical-50'
                        : 'border-ink-100 bg-white hover:border-ink-200',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSession(session.id)}
                      className="focus-ring min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-sm font-semibold text-ink-900">{session.title}</div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-400">
                        <span>{formatSessionTime(session.updatedAt)}</span>
                        <span>saved session</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      className="focus-ring rounded-full p-2 text-ink-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      aria-label={`Delete ${session.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-ink-200 bg-ink-50 px-4 py-4 text-sm leading-6 text-ink-500">
                Start a new chat to create a saved verification thread.
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            'mt-auto mb-4 h-px bg-ink-150/90',
            collapsed ? 'lg:mx-0' : 'mx-1',
          )}
          aria-hidden="true"
        />

        <nav className="flex flex-col gap-2" aria-label="Primary">
          {navItems.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? navAriaLabel(label) : undefined}
              className={({ isActive }) =>
                cn(
                  'focus-ring flex items-center rounded-[1.05rem] border border-ink-150 bg-white px-4 py-3 text-sm font-medium transition',
                  collapsed ? 'lg:justify-center lg:gap-0' : 'gap-3',
                  isActive
                    ? 'border-clinical-200 bg-clinical-50 text-clinical-950'
                    : 'text-ink-600 hover:border-ink-200 hover:bg-ink-50 hover:text-ink-900',
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span className={cn(collapsed && 'lg:hidden')}>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <button
        type="button"
        onClick={onOpen}
        className="focus-ring fixed left-4 top-4 z-20 inline-flex rounded-full border border-white/80 bg-white/90 p-3 text-ink-600 shadow-soft backdrop-blur lg:hidden"
        aria-label="Open sidebar"
      >
        <PanelLeftOpen className="h-4 w-4" />
      </button>
    </>
  )
}
