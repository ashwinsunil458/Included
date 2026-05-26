'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Brain, Volume2, Captions, Languages, BookOpen, HelpCircle } from 'lucide-react'
import { AIBadge } from '@/components/ui/ai-badge'
import { Waveform } from '@/components/decorative/waveform'
import { useAccessibility } from '@/components/accessibility-provider'

const features = [
  {
    id: 'simplification',
    icon: Brain,
    title: 'Smart Simplification',
    description: 'GPT-4 adapts content to three reading levels while preserving meaning.',
    size: 'large',
    gradient: 'from-violet/10 to-primary/5',
  },
  {
    id: 'tts',
    icon: Volume2,
    title: 'Neural TTS',
    description: 'Natural-sounding voice synthesis in 50+ languages.',
    size: 'medium',
    gradient: 'from-coral/10 to-orange-400/5',
  },
  {
    id: 'captions',
    icon: Captions,
    title: 'Auto Captions',
    description: 'Whisper-powered transcription for all audio content.',
    size: 'medium',
    gradient: 'from-mint/10 to-emerald-400/5',
  },
  {
    id: 'translation',
    icon: Languages,
    title: 'Translation',
    description: 'Instant translation between 50+ languages.',
    size: 'small',
    gradient: 'from-yellow/10 to-amber-400/5',
  },
  {
    id: 'packs',
    icon: BookOpen,
    title: 'Study Packs',
    description: 'Auto-generated summaries, notes, and flashcards.',
    size: 'small',
    gradient: 'from-pink-500/10 to-rose-400/5',
  },
  {
    id: 'quizzes',
    icon: HelpCircle,
    title: 'Adaptive Quizzes',
    description: 'AI-generated questions that adapt to your learning pace.',
    size: 'medium',
    gradient: 'from-sky-500/10 to-blue-400/5',
  },
]

const readingLevels = ['Basic', 'Standard', 'Advanced']
const languages = ['EN', 'ES', 'FR', 'DE', 'ZH', 'JA', 'AR', 'PT']

function SimplificationPreview() {
  const [activeLevel, setActiveLevel] = useState(0)
  const { reducedMotion } = useAccessibility()

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveLevel((prev) => (prev + 1) % 3)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mt-4 space-y-3">
      <div className="flex gap-2">
        {readingLevels.map((level, index) => (
          <motion.span
            key={level}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              activeLevel === index
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
            animate={activeLevel === index && !reducedMotion ? { scale: [1, 1.05, 1] } : {}}
            transition={{ duration: 0.3 }}
          >
            {level}
          </motion.span>
        ))}
      </div>
      <AIBadge size="sm" className="mt-2" />
    </div>
  )
}

function TTSPreview() {
  return (
    <div className="mt-4">
      <Waveform bars={20} variant="mini" isPlaying={true} color="bg-coral/60" />
    </div>
  )
}

function CaptionsPreview() {
  const [activeIndex, setActiveIndex] = useState(0)
  const captions = [
    { time: '0:00', text: 'Welcome to the course...' },
    { time: '0:05', text: 'Today we will learn about...' },
    { time: '0:12', text: 'Let\'s start with the basics...' },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % captions.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [captions.length])

  return (
    <div className="mt-4 space-y-1">
      {captions.map((caption, index) => (
        <div
          key={index}
          className={`flex items-center gap-2 text-xs transition-opacity ${
            index === activeIndex ? 'opacity-100' : 'opacity-40'
          }`}
        >
          <span className="text-muted-foreground font-mono">{caption.time}</span>
          <span className={index === activeIndex ? 'text-foreground' : 'text-muted-foreground'}>
            {caption.text}
          </span>
        </div>
      ))}
    </div>
  )
}

function TranslationPreview() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const { reducedMotion } = useAccessibility()

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % (languages.length - 1))
    }, 1500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mt-4 flex items-center gap-2 text-sm">
      <span className="font-mono text-primary">{languages[0]}</span>
      <motion.span
        animate={reducedMotion ? {} : { rotate: [0, 180, 360] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
      >
        →
      </motion.span>
      <span className="font-mono text-coral">{languages[currentIndex + 1]}</span>
    </div>
  )
}

function StudyPacksPreview() {
  const { reducedMotion } = useAccessibility()
  const cards = ['Summary', 'Notes', 'Flashcards']

  return (
    <div className="mt-4 relative h-16">
      {cards.map((card, index) => (
        <motion.div
          key={card}
          className="absolute w-full h-10 rounded-lg bg-card border border-border/50 flex items-center px-3 text-xs font-medium shadow-sm"
          style={{
            top: index * 8,
            left: index * 4,
            zIndex: 3 - index,
          }}
          animate={reducedMotion ? {} : {
            y: [0, -2, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: index * 0.2,
          }}
        >
          {card}
        </motion.div>
      ))}
    </div>
  )
}

function QuizPreview() {
  const [selected, setSelected] = useState<number | null>(null)
  const { reducedMotion } = useAccessibility()

  useEffect(() => {
    const interval = setInterval(() => {
      setSelected((prev) => (prev === null ? 0 : prev === 0 ? 1 : null))
    }, 1500)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      {['A', 'B', 'C', 'D'].map((option, index) => (
        <motion.div
          key={option}
          className={`h-8 rounded-lg flex items-center justify-center text-xs font-medium transition-colors ${
            selected === index
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground'
          }`}
          animate={selected === index && !reducedMotion ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 0.3 }}
        >
          {option}
        </motion.div>
      ))}
    </div>
  )
}

function getPreview(id: string) {
  switch (id) {
    case 'simplification':
      return <SimplificationPreview />
    case 'tts':
      return <TTSPreview />
    case 'captions':
      return <CaptionsPreview />
    case 'translation':
      return <TranslationPreview />
    case 'packs':
      return <StudyPacksPreview />
    case 'quizzes':
      return <QuizPreview />
    default:
      return null
  }
}

export function FeatureBento() {
  const { reducedMotion } = useAccessibility()

  return (
    <section className="relative py-24" id="features">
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
            Powerful{' '}
            <span className="font-serif italic text-primary">features</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to make learning accessible, all powered by AI.
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-[200px]">
          {features.map((feature, index) => {
            const sizeClasses = {
              large: 'md:col-span-2 md:row-span-2',
              medium: 'md:col-span-2 lg:col-span-1 md:row-span-1',
              small: 'md:col-span-1 md:row-span-1',
            }

            return (
              <motion.div
                key={feature.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: reducedMotion ? 0 : 0.4,
                  delay: reducedMotion ? 0 : index * 0.1,
                }}
                className={`${sizeClasses[feature.size as keyof typeof sizeClasses]}`}
              >
                <motion.div
                  className={`h-full rounded-3xl border border-border/50 bg-gradient-to-br ${feature.gradient} p-6 overflow-hidden group`}
                  whileHover={reducedMotion ? {} : { scale: 1.02, y: -4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-background/80 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                  {getPreview(feature.id)}
                </motion.div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
