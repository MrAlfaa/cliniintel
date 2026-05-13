import AddRoundedIcon from '@mui/icons-material/AddRounded'
import AnalyticsRoundedIcon from '@mui/icons-material/AnalyticsRounded'
import ArchiveRoundedIcon from '@mui/icons-material/ArchiveRounded'
import DescriptionRoundedIcon from '@mui/icons-material/DescriptionRounded'
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded'
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded'
import RssFeedRoundedIcon from '@mui/icons-material/RssFeedRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import clsx from 'clsx'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import type { NavKey } from '../types/models'
import { useAuth } from '../context/useAuth'
import { BrandBlock } from './Branding'
import styles from './Shell.module.css'

const primaryNav = [
  { key: 'dashboard', label: 'Analysis', to: '/dashboard', icon: <AnalyticsRoundedIcon fontSize="small" /> },
  { key: 'research-feed', label: 'Research Feed', to: '/research-feed', icon: <RssFeedRoundedIcon fontSize="small" /> },
  { key: 'verified-sources', label: 'Verified Sources', to: '/verified-sources', icon: <VerifiedRoundedIcon fontSize="small" /> },
  { key: 'analysis-reports', label: 'Reports', to: '/analysis-reports', icon: <DescriptionRoundedIcon fontSize="small" /> },
  { key: 'archive', label: 'Archive', to: '/archive', icon: <ArchiveRoundedIcon fontSize="small" /> },
] as const

const footerNav = [
  { key: 'settings', label: 'Settings', to: '/settings', icon: <SettingsRoundedIcon fontSize="small" /> },
  { key: 'support', label: 'Support', to: '/dashboard', icon: <HelpOutlineRoundedIcon fontSize="small" /> },
] as const

export function SidebarNav({ current }: { current: NavKey }) {
  return (
    <aside className={styles.sidebar}>
      <BrandBlock title="ClinicalIntel" subtitle="AI framework v2.4" />

      <nav className={styles.navList} aria-label="Primary">
        {primaryNav.map((item) => (
          <NavLink
            key={item.key}
            to={item.to}
            className={({ isActive }) =>
              clsx(isActive || current === item.key ? styles.navItemActive : styles.navItem)
            }
          >
            {item.icon}
            <span className={styles.navItemLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className={styles.navItemActive}
        style={{ marginTop: '1rem', background: 'var(--gradient-primary)', color: 'white' }}
      >
        <AddRoundedIcon fontSize="small" />
        <span className={styles.navItemLabel}>New Analysis</span>
      </button>

      <div className={styles.sidebarFooter}>
        {footerNav.map((item) => (
          <NavLink key={item.key} to={item.to} className={styles.navItem}>
            {item.icon}
            <span className={styles.navItemLabel}>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  )
}

export function TopHeader({
  title,
  description,
  searchPlaceholder,
}: {
  title: string
  description: string
  searchPlaceholder: string
}) {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <div className={styles.headerLeft}>
          <div>
            <div className={styles.headerTitle}>{title}</div>
            <div className={styles.headerDescription}>{description}</div>
          </div>
          <div className={styles.searchWrap}>
            <SearchRoundedIcon className={styles.searchIcon} fontSize="small" />
            <input
              aria-label="Search"
              className={styles.searchInput}
              placeholder={searchPlaceholder}
            />
          </div>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.headerLinks}>
            <Link to="/dashboard" className={styles.headerLink}>
              Integrations
            </Link>
            <Link to="/research-feed" className={styles.headerLink}>
              Research
            </Link>
            <Link to="/analysis-reports" className={styles.headerLink}>
              Whitepaper
            </Link>
          </div>
          <button type="button" className={styles.iconButton} aria-label="Notifications">
            <NotificationsNoneRoundedIcon fontSize="small" />
          </button>
          <button
            type="button"
            className={styles.userChip}
            onClick={() => {
              logout()
              navigate('/login')
            }}
            aria-label="Logout"
          >
            <div className={styles.avatar}>{currentUser?.initials ?? 'CI'}</div>
            <div className={styles.userMeta}>
              <span className={styles.userName}>{currentUser?.name ?? 'Analyst'}</span>
              <span className={styles.userRole}>{currentUser?.role ?? 'Research lead'}</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  )
}
