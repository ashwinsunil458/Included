'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Volume2, Eye, Languages } from 'lucide-react'
import { AIBadge } from '@/components/ui/ai-badge'
import { Waveform } from '@/components/decorative/waveform'
import { useAccessibility } from '@/components/accessibility-provider'

const readingLevels = ['Basic', 'Standard', 'Advanced']
const originalText = "The mitochondria, often referred to as the powerhouse of the cell, are membrane-bound organelles found in the cytoplasm of eukaryotic cells."
const simplifiedText = "Mitochondria are tiny parts inside cells that make energy. Think of them as the cell's batteries."

export function HeroPreview() {
  const [currentLevel, setCurrentLevel] = useState(0)
  const [displayText, setDisplayText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const { reducedMotion } = useAccessibility()

  // Cycle through reading levels
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentLevel((prev) => (prev + 1) % 3)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  // Typewriter effect for simplified text
  useEffect(() => {
    if (currentLevel === 0) {
      setIsTyping(true)
      setDisplayText('')
      let i = 0
      const text = simplifiedText
      const timer = setInterval(() => {
        if (i < text.length) {
          setDisplayText(text.slice(0, i + 1))
          i++
        } else {
          clearInterval(timer)
          setIsTyping(false)
        }
      }, reducedMotion ? 0 : 20)
      return () => clearInterval(timer)
    } else {
      setDisplayText(originalText)
      setIsTyping(false)
    }
  }, [currentLevel, reducedMotion])

  return (
    <div className="relative">
      {/* Glow effect behind card */}
      <div className="absolute -inset-4 bg-gradient-to-r from-violet/20 via-coral/20 to-mint/20 rounded-3xl blur-2xl opacity-60" />

      {/* Main Card */}
      <motion.div
        className="relative rounded-3xl border border-border/50 bg-card/90 backdrop-blur-xl p-6 shadow-2xl shadow-primary/10 overflow-hidden"
        whileHover={reducedMotion ? {} : { y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet to-coral flex items-center justify-center">
              <Eye className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Document Preview</h3>
              <p className="text-xs text-muted-foreground">Biology 101</p>
            </div>
          </div>
          <AIBadge size="sm" />
        </div>

        {/* Reading Level Pills */}
        <div className="flex gap-2 mb-4">
          {readingLevels.map((level, index) => (
            <motion.button
              key={level}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                currentLevel === index
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
              animate={currentLevel === index && !reducedMotion ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 0.3 }}
            >
              {level}
            </motion.button>
          ))}
        </div>

        {/* Content Area */}
        <div className="relative rounded-2xl bg-muted/50 p-4 min-h-[120px]">
          <AnimatePresence mode="wait">
            <motion.p
              key={currentLevel}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: reducedMotion ? 0 : 0.3 }}
              className="text-sm text-foreground leading-relaxed"
            >
              {displayText}
              {isTyping && (
                <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse" />
              )}
            </motion.p>
          </AnimatePresence>

          {/* Shimmer overlay when typing */}
          {isTyping && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent shimmer pointer-events-none rounded-2xl" />
          )}
        </div>

        {/* Bottom Actions */}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mint/10 text-mint text-xs font-medium hover:bg-mint/20 transition-colors">
              <Volume2 className="w-3.5 h-3.5" />
              Listen
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-coral/10 text-coral text-xs font-medium hover:bg-coral/20 transition-colors">
              <Languages className="w-3.5 h-3.5" />
              Translate
            </button>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="w-3 h-3 text-violet" />
            GPT-4 Enhanced
          </div>
        </div>

        {/* Mini Waveform */}
        <div className="mt-4 pt-4 border-t border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Volume2 className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1">
              <Waveform bars={30} variant="mini" isPlaying={true} color="bg-primary/60" />
            </div>
            <span className="text-xs text-muted-foreground">0:42</span>
          </div>
        </div>
      </motion.div>

      {/* Floating decoration cards */}
      <motion.div
        className="absolute -top-4 -right-4 rounded-2xl bg-gradient-to-br from-coral to-coral/80 p-3 shadow-lg"
        animate={reducedMotion ? {} : { y: [0, -6, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Volume2 className="w-5 h-5 text-white" />
      </motion.div>

      <motion.div
        className="absolute -bottom-2 -left-4 rounded-2xl bg-gradient-to-br from-mint to-mint/80 p-3 shadow-lg"
        animate={reducedMotion ? {} : { y: [0, 6, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
      >
        <Languages className="w-5 h-5 text-white" />
      </motion.div>

      <motion.div
        className="absolute top-1/2 -right-8 rounded-2xl bg-gradient-to-br from-yellow to-yellow/80 p-3 shadow-lg"
        animate={reducedMotion ? {} : { y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <Sparkles className="w-5 h-5 text-foreground" />
      </motion.div>
    </div>
  )
}
