import { motion } from 'framer-motion'
import type { PropsWithChildren } from 'react'
import type { AuthHighlight } from '../types/app'
import { ShieldCheck, Sparkles, Stethoscope } from 'lucide-react'

const icons = [ShieldCheck, Sparkles, Stethoscope]

interface AuthSplitLayoutProps extends PropsWithChildren {
  eyebrow: string
  title: string
  subtitle: string
  heroHeadline: string
  heroCopy: string
  features: AuthHighlight[]
}

export function AuthSplitLayout({
  eyebrow,
  title,
  subtitle,
  heroHeadline,
  heroCopy,
  features,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f5f8fa] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-[1500px] overflow-hidden rounded-[2rem] border border-ink-100 bg-white shadow-panel lg:grid-cols-[0.95fr_1.05fr]">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="flex items-center px-6 py-10 sm:px-10 lg:px-14"
        >
          <div className="w-full max-w-xl">
            <div className="mb-10">
              <div className="font-display text-2xl font-bold tracking-tight text-clinical-900">ClinicalIntel</div>
              <div className="mt-5 inline-flex rounded-full border border-clinical-150 bg-clinical-50 px-4 py-2 text-sm font-semibold text-clinical-800">
                {eyebrow}
              </div>
              <h1 className="mt-10 font-display text-4xl font-bold tracking-tight text-ink-950 sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-lg text-base leading-7 text-ink-500">{subtitle}</p>
            </div>
            {children}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="bg-[#edf8f6] px-6 py-10 sm:px-10 lg:px-14"
        >
          <div className="flex h-full flex-col justify-center">
            <div>
              <div className="text-sm font-semibold text-clinical-700">Premium clinical verification</div>
              <h2 className="mt-6 max-w-xl font-display text-4xl font-bold tracking-tight text-balance text-ink-950 sm:text-5xl">
                {heroHeadline}
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-500">{heroCopy}</p>
            </div>

            <div className="mt-10 grid gap-5">
              {features.map((feature, index) => {
                const Icon = icons[index % icons.length]

                return (
                  <div
                    key={feature.id}
                    className="rounded-[1.6rem] border border-ink-100 bg-white px-6 py-6"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-clinical-50 p-3 text-clinical-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="font-display text-lg font-semibold text-ink-950">{feature.title}</div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-ink-500">{feature.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  )
}
