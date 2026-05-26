'use client'

import { motion } from 'framer-motion'
import { useAccessibility } from '@/components/accessibility-provider'

interface WaveformProps {
  className?: string
  bars?: number
  isPlaying?: boolean
  variant?: 'default' | 'mini' | 'large'
  color?: string
}

export function Waveform({ 
  className = '', 
  bars = 40, 
  isPlaying = true,
  variant = 'default',
  color = 'bg-primary'
}: WaveformProps) {
  const { reducedMotion } = useAccessibility()

  const heights = {
    default: { min: 4, max: 32 },
    mini: { min: 2, max: 16 },
    large: { min: 8, max: 64 },
  }

  const { min, max } = heights[variant]
  const gap = variant === 'mini' ? 'gap-[2px]' : 'gap-1'

  return (
    <div 
      className={`flex items-center justify-center ${gap} ${className}`}
      role="img"
      aria-label={isPlaying ? "Audio playing" : "Audio paused"}
    >
      {Array.from({ length: bars }).map((_, i) => {
        // Create a pseudo-random pattern based on index
        const baseHeight = Math.sin(i * 0.5) * 0.5 + 0.5
        const randomFactor = Math.sin(i * 1.7) * 0.3 + 0.7
        const height = min + (max - min) * baseHeight * randomFactor

        return (
          <motion.div
            key={i}
            className={`${color} rounded-full`}
            style={{
              width: variant === 'mini' ? 2 : 3,
              height: isPlaying ? undefined : height * 0.3,
            }}
            animate={isPlaying && !reducedMotion ? {
              height: [
                height * 0.3,
                height,
                height * 0.5,
                height * 0.8,
                height * 0.3,
              ],
            } : {}}
            transition={{
              duration: 1 + Math.random() * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.02,
            }}
            initial={{ height: height * 0.3 }}
          />
        )
      })}
    </div>
  )
}
