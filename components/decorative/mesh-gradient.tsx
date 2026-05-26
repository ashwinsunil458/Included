'use client'

import { motion } from 'framer-motion'
import { useAccessibility } from '@/components/accessibility-provider'

interface MeshGradientProps {
  className?: string
  variant?: 'hero' | 'subtle' | 'aurora'
}

export function MeshGradient({ className = '', variant = 'hero' }: MeshGradientProps) {
  const { reducedMotion } = useAccessibility()

  const blobs = [
    { color: 'bg-coral/30', size: 'w-[600px] h-[600px]', position: 'top-[-200px] left-[-100px]', delay: 0 },
    { color: 'bg-violet/30', size: 'w-[500px] h-[500px]', position: 'top-[100px] right-[-150px]', delay: 1 },
    { color: 'bg-mint/20', size: 'w-[400px] h-[400px]', position: 'bottom-[-100px] left-[30%]', delay: 2 },
    { color: 'bg-yellow/20', size: 'w-[300px] h-[300px]', position: 'top-[50%] left-[20%]', delay: 1.5 },
  ]

  if (variant === 'subtle') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-violet/5 via-transparent to-coral/5" />
      </div>
    )
  }

  if (variant === 'aurora') {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
        <motion.div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 80% 50% at 20% 40%, rgba(91, 79, 233, 0.15), transparent),
              radial-gradient(ellipse 60% 40% at 80% 60%, rgba(255, 123, 107, 0.1), transparent),
              radial-gradient(ellipse 50% 30% at 50% 80%, rgba(78, 205, 196, 0.1), transparent)
            `,
          }}
          animate={reducedMotion ? {} : {
            opacity: [0.5, 0.8, 0.5],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      </div>
    )
  }

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`} aria-hidden="true">
      {blobs.map((blob, index) => (
        <motion.div
          key={index}
          className={`absolute rounded-full blur-3xl ${blob.color} ${blob.size} ${blob.position}`}
          animate={reducedMotion ? {} : {
            scale: [1, 1.1, 1],
            x: [0, 30, 0],
            y: [0, -20, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: blob.delay,
          }}
        />
      ))}
      {/* Noise overlay */}
      <div className="absolute inset-0 opacity-[0.015] mix-blend-overlay" 
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  )
}
