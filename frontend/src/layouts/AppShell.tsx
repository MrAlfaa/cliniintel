import type { PropsWithChildren } from 'react'
import type { NavKey } from '../types/models'
import { SidebarNav, TopHeader } from '../components/Shell'
import shellStyles from '../components/Shell.module.css'

export function AppShell({
  current,
  title,
  description,
  searchPlaceholder,
  children,
}: PropsWithChildren<{
  current: NavKey
  title: string
  description: string
  searchPlaceholder: string
}>) {
  return (
    <div className={`page-shell ${shellStyles.appShell}`}>
      <div className="grain-overlay" />
      <SidebarNav current={current} />
      <div className={shellStyles.contentWrap}>
        <TopHeader
          title={title}
          description={description}
          searchPlaceholder={searchPlaceholder}
        />
        <main className={shellStyles.main}>{children}</main>
      </div>
    </div>
  )
}
