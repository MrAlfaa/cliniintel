import { useEffect, useState } from 'react'
import { Bell, DatabaseZap, Download, RotateCcw, Save, UserRound } from 'lucide-react'

const settingsKey = 'clinicalintel.settings'

const defaultSettings = {
  profile: {
    name: 'Dhananjaya Kumara',
    role: 'Research Lead',
    institution: 'Clinical Intelligence Lab',
  },
  notifications: {
    completedAnalysis: true,
    highRiskFlags: true,
    sourceSync: false,
  },
  sources: {
    pubmed: true,
    who: true,
    cdc: true,
    cadence: 'Every 6 hours',
  },
  exports: {
    format: 'Text summary',
    includeEvidenceCounts: true,
    includeTiming: true,
  },
}

type SettingsState = typeof defaultSettings

function loadSettings(): SettingsState {
  try {
    const raw = window.localStorage.getItem(settingsKey)
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings
  } catch {
    return defaultSettings
  }
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="focus-ring flex items-center justify-between gap-4 rounded-2xl border border-ink-100 bg-white px-4 py-3 text-left"
    >
      <span className="text-sm font-semibold text-ink-700">{label}</span>
      <span
        className={`relative h-6 w-11 rounded-full transition ${
          checked ? 'bg-clinical-800' : 'bg-ink-200'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </span>
    </button>
  )
}

export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings())
  const [status, setStatus] = useState('Local prototype preferences')

  useEffect(() => {
    const timeout = window.setTimeout(() => setStatus('Local prototype preferences'), 2200)
    return () => window.clearTimeout(timeout)
  }, [status])

  function saveSettings() {
    window.localStorage.setItem(settingsKey, JSON.stringify(settings))
    setStatus('Preferences saved locally')
  }

  function resetSettings() {
    setSettings(defaultSettings)
    window.localStorage.setItem(settingsKey, JSON.stringify(defaultSettings))
    setStatus('Defaults restored')
  }

  return (
    <div className="grid gap-6">
      <section className="surface-panel px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ink-400">Settings</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink-950">
              Workspace preferences for ClinicalIntel.
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink-500">
              These controls are stored locally in this prototype. They are ready to connect to account-backed preferences when authentication is expanded.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetSettings}
              className="focus-ring inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-4 py-3 text-sm font-semibold text-ink-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={saveSettings}
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-clinical-900 px-4 py-3 text-sm font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              Save preferences
            </button>
          </div>
        </div>
        <div className="mt-5 inline-flex rounded-full border border-clinical-100 bg-clinical-50 px-3 py-1.5 text-xs font-semibold text-clinical-700">
          {status}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="surface-panel px-5 py-5">
          <div className="flex items-center gap-3">
            <UserRound className="h-5 w-5 text-clinical-700" />
            <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950">Profile</h3>
          </div>
          <div className="mt-5 grid gap-3">
            {(['name', 'role', 'institution'] as const).map((field) => (
              <label key={field} className="grid gap-2 text-sm font-semibold capitalize text-ink-600">
                {field}
                <input
                  value={settings.profile[field]}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      profile: { ...current.profile, [field]: event.target.value },
                    }))
                  }
                  className="focus-ring rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-800"
                />
              </label>
            ))}
          </div>
        </article>

        <article className="surface-panel px-5 py-5">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-clinical-700" />
            <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950">Notifications</h3>
          </div>
          <div className="mt-5 grid gap-3">
            <Toggle
              checked={settings.notifications.completedAnalysis}
              label="Completed analysis alerts"
              onChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, completedAnalysis: checked },
                }))
              }
            />
            <Toggle
              checked={settings.notifications.highRiskFlags}
              label="High-risk misinformation flags"
              onChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, highRiskFlags: checked },
                }))
              }
            />
            <Toggle
              checked={settings.notifications.sourceSync}
              label="Trusted-source sync updates"
              onChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  notifications: { ...current.notifications, sourceSync: checked },
                }))
              }
            />
          </div>
        </article>

        <article className="surface-panel px-5 py-5">
          <div className="flex items-center gap-3">
            <DatabaseZap className="h-5 w-5 text-clinical-700" />
            <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950">Source sync</h3>
          </div>
          <div className="mt-5 grid gap-3">
            {(['pubmed', 'who', 'cdc'] as const).map((source) => (
              <Toggle
                key={source}
                checked={settings.sources[source]}
                label={`${source.toUpperCase()} enabled`}
                onChange={(checked) =>
                  setSettings((current) => ({
                    ...current,
                    sources: { ...current.sources, [source]: checked },
                  }))
                }
              />
            ))}
            <label className="grid gap-2 text-sm font-semibold text-ink-600">
              Refresh cadence
              <select
                value={settings.sources.cadence}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    sources: { ...current.sources, cadence: event.target.value },
                  }))
                }
                className="focus-ring rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-800"
              >
                <option>Every hour</option>
                <option>Every 6 hours</option>
                <option>Daily</option>
              </select>
            </label>
          </div>
        </article>

        <article className="surface-panel px-5 py-5">
          <div className="flex items-center gap-3">
            <Download className="h-5 w-5 text-clinical-700" />
            <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950">Report exports</h3>
          </div>
          <div className="mt-5 grid gap-3">
            <label className="grid gap-2 text-sm font-semibold text-ink-600">
              Default format
              <select
                value={settings.exports.format}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    exports: { ...current.exports, format: event.target.value },
                  }))
                }
                className="focus-ring rounded-2xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-800"
              >
                <option>Text summary</option>
                <option>JSON metadata</option>
                <option>Clinical brief</option>
              </select>
            </label>
            <Toggle
              checked={settings.exports.includeEvidenceCounts}
              label="Include evidence counts"
              onChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  exports: { ...current.exports, includeEvidenceCounts: checked },
                }))
              }
            />
            <Toggle
              checked={settings.exports.includeTiming}
              label="Include timing metadata"
              onChange={(checked) =>
                setSettings((current) => ({
                  ...current,
                  exports: { ...current.exports, includeTiming: checked },
                }))
              }
            />
          </div>
        </article>
      </section>
    </div>
  )
}
