import type { SettingsSection } from '../types/app'

export const settingsSections: SettingsSection[] = [
  {
    id: 'profile',
    title: 'Profile',
    description: 'Name, role, institutional identity, and analyst workspace preferences.',
  },
  {
    id: 'notifications',
    title: 'Notification preferences',
    description: 'Alert routing for completed analyses, source updates, and high-risk misinformation flags.',
  },
  {
    id: 'source-sync',
    title: 'Source sync settings',
    description: 'Trusted-source refresh windows, evidence freshness thresholds, and verification cadence.',
  },
  {
    id: 'export',
    title: 'Report export preferences',
    description: 'Default formats and metadata fields for PDF, CSV, and analyst summary exports.',
  },
]
