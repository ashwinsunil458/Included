'use client'

import { motion } from 'framer-motion'
import { Eye, Ear, Brain, Wifi, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useAccessibility } from '@/components/accessibility-provider'

const cards = [
  {
    icon: Eye,
    title: 'Visual Impairment',
    description: 'Screen reader optimized content, high contrast modes, and audio descriptions for all materials.',
    gradient: 'from-violet to-primary',
    bgGlow: 'bg-violet/20',
    href: '/onboarding?type=visual',
  },
  {
    icon: Ear,
    title: 'Hearing Impairment',
    description: 'Auto-generated captions, sign language support, and visual alerts for audio content.',
    gradient: 'from-coral to-orange-400',
    bgGlow: 'bg-coral/20',
    href: '/onboarding?type=hearing',
  },
  {
    icon: Brain,
    title: 'Cognitive & Neurodiverse',
    description: 'Simplified reading levels, distraction-free modes, and customizable pacing.',
    gradient: 'from-mint to-emerald-400',
    bgGlow: 'bg-mint/20',
    href: '/onboarding?type=cognitive',
  },
  {
    icon: Wifi,
    title: 'Low Bandwidth',
    description: 'Optimized content delivery, offline access, and data-saving modes for all connections.',
    gradient: 'from-yellow to-amber-400',
    bgGlow: 'bg-yellow/20',
    href: '/onboarding?type=bandwidth',
  },
]

export function DisabilityCards() {
  const { reducedMotion } = useAccessibility()

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reducedMotion ? 0 : 0.5,
      },
    },
  }

  return (
    <section className="relative py-24 overflow-hidden" id="accessibility">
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
            Designed for{' '}
            <span className="font-serif italic text-primary">every</span> learner
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Our platform adapts to your unique needs, ensuring everyone has equal access to education.
          </p>
        </motion.div>

        {/* Cards Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {cards.map((card) => (
            <motion.div key={card.title} variants={itemVariants}>
              <Link href={card.href} className="block group">
                <motion.div
                  className="relative rounded-3xl border border-border/50 bg-card p-8 overflow-hidden h-full"
                  whileHover={reducedMotion ? {} : { scale: 1.02, y: -4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  {/* Background glow */}
                  <div className={`absolute -top-20 -right-20 w-64 h-64 ${card.bgGlow} rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                  
                  {/* Icon */}
                  <div className={`relative w-16 h-16 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center mb-6 shadow-lg`}>
                    <card.icon className="w-8 h-8 text-white" />
                  </div>

                  {/* Content */}
                  <h3 className="relative text-xl font-semibold text-foreground mb-2">
                    {card.title}
                  </h3>
                  <p className="relative text-muted-foreground leading-relaxed mb-4">
                    {card.description}
                  </p>

                  {/* Explore link */}
                  <div className="relative flex items-center text-primary font-medium text-sm">
                    Explore
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
