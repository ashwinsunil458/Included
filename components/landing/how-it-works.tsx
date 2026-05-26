'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Upload, Sparkles, GraduationCap } from 'lucide-react'
import { useAccessibility } from '@/components/accessibility-provider'

const steps = [
  {
    icon: Upload,
    title: 'Upload',
    description: 'Drop any PDF, DOCX, or text file into our platform.',
    color: 'from-violet to-primary',
  },
  {
    icon: Sparkles,
    title: 'AI Adapts',
    description: 'Our AI analyzes and transforms content for accessibility.',
    color: 'from-coral to-orange-400',
  },
  {
    icon: GraduationCap,
    title: 'Learn',
    description: 'Access your materials in the format that works for you.',
    color: 'from-mint to-emerald-400',
  },
]

export function HowItWorks() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })
  const { reducedMotion } = useAccessibility()

  return (
    <section className="relative py-24 bg-muted/30" id="how-it-works">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground">
            How it{' '}
            <span className="font-serif italic text-primary">works</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Three simple steps to accessible learning.
          </p>
        </motion.div>

        {/* Steps */}
        <div ref={ref} className="relative">
          {/* Connector Line (Desktop) */}
          <svg
            className="hidden lg:block absolute top-1/2 left-0 right-0 -translate-y-1/2 h-2 w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <motion.line
              x1="16.666%"
              y1="50%"
              x2="83.333%"
              y2="50%"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="8 8"
              className="text-border"
              initial={{ pathLength: 0 }}
              animate={isInView ? { pathLength: 1 } : { pathLength: 0 }}
              transition={{ duration: reducedMotion ? 0 : 1.5, ease: 'easeInOut' }}
            />
          </svg>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: reducedMotion ? 0 : 0.5,
                  delay: reducedMotion ? 0 : index * 0.2,
                }}
                className="relative flex flex-col items-center text-center"
              >
                {/* Step Number */}
                <motion.div
                  className={`relative w-24 h-24 rounded-3xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-xl mb-6`}
                  whileHover={reducedMotion ? {} : { scale: 1.05, rotate: 3 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <step.icon className="w-10 h-10 text-white" />
                  
                  {/* Pulsing ring for AI step */}
                  {index === 1 && (
                    <motion.div
                      className="absolute inset-0 rounded-3xl border-2 border-coral"
                      animate={reducedMotion ? {} : {
                        scale: [1, 1.2, 1],
                        opacity: [0.5, 0, 0.5],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  )}
                </motion.div>

                {/* Content */}
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground max-w-xs">
                  {step.description}
                </p>

                {/* Step indicator */}
                <div className="absolute -top-2 -right-2 lg:relative lg:top-0 lg:right-0 lg:mt-4">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-background border-2 border-border text-sm font-bold text-foreground">
                    {index + 1}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
