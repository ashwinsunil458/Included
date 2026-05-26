'use client'

import { motion } from 'framer-motion'
import { CountUp } from '@/components/ui/count-up'
import { useAccessibility } from '@/components/accessibility-provider'

const stats = [
  { value: 10000, suffix: '+', label: 'Students' },
  { value: 500000, suffix: '+', label: 'Documents' },
  { value: 50, suffix: '+', label: 'Languages' },
  { value: 99.9, suffix: '%', label: 'Uptime', decimals: 1 },
]

export function StatsStrip() {
  const { reducedMotion } = useAccessibility()

  return (
    <section className="relative py-16 bg-gradient-to-r from-primary via-violet to-coral">
      {/* Pattern overlay */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `radial-gradient(circle, white 1px, transparent 1px)`,
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: reducedMotion ? 0 : 0.5,
                delay: reducedMotion ? 0 : index * 0.1,
              }}
            >
              <div className="text-4xl sm:text-5xl font-bold text-white">
                <CountUp 
                  end={stat.value} 
                  suffix={stat.suffix} 
                  decimals={stat.decimals || 0}
                />
              </div>
              <div className="mt-2 text-white/80 font-medium">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
