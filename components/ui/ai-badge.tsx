'use client'

import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { useAccessibility } from '@/components/accessibility-provider'

interface AIBadgeProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

export function AIBadge({ className = '', size = 'md', text = 'AI Simplified' }: AIBadgeProps) {
  const { reducedMotion } = useAccessibility()

  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
    lg: 'text-base px-4 py-1.5 gap-2',
  }

  const iconSizes = {
    sm: 10,
    md: 14,
    lg: 16,
  }

  return (
    <motion.span
      className={`inline-flex items-center rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-medium ${sizes[size]} ${className}`}
      animate={reducedMotion ? {} : {
        boxShadow: [
          '0 0 0 0 rgba(139, 92, 246, 0.4)',
          '0 0 20px 4px rgba(139, 92, 246, 0.2)',
          '0 0 0 0 rgba(139, 92, 246, 0.4)',
        ],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <Sparkles size={iconSizes[size]} className="flex-shrink-0" />
      {text}
    </motion.span>
  )
}
