'use client'

import { motion } from 'framer-motion'
import { useAccessibility } from '@/components/accessibility-provider'

interface FloatingShapesProps {
  className?: string
  density?: 'sparse' | 'normal' | 'dense'
}

export function FloatingShapes({ className = '', density = 'normal' }: FloatingShapesProps) {
  const { reducedMotion } = useAccessibility()

  const shapes = {
    sparse: [
      { type: 'circle', size: 12, position: 'top-[20%] right-[15%]', color: 'fill-coral/40', delay: 0 },
      { type: 'square', size: 8, position: 'bottom-[30%] left-[10%]', color: 'fill-mint/40', delay: 1 },
      { type: 'star', size: 16, position: 'top-[60%] right-[25%]', color: 'fill-yellow/40', delay: 2 },
    ],
    normal: [
      { type: 'circle', size: 12, position: 'top-[15%] right-[10%]', color: 'fill-coral/40', delay: 0 },
      { type: 'square', size: 10, position: 'bottom-[25%] left-[8%]', color: 'fill-mint/40', delay: 0.5 },
      { type: 'star', size: 18, position: 'top-[55%] right-[20%]', color: 'fill-yellow/40', delay: 1 },
      { type: 'circle', size: 8, position: 'top-[35%] left-[15%]', color: 'fill-violet/40', delay: 1.5 },
      { type: 'donut', size: 14, position: 'bottom-[40%] right-[30%]', color: 'stroke-coral/40', delay: 2 },
      { type: 'squiggle', size: 24, position: 'top-[70%] left-[25%]', color: 'stroke-mint/40', delay: 2.5 },
    ],
    dense: [
      { type: 'circle', size: 12, position: 'top-[10%] right-[8%]', color: 'fill-coral/30', delay: 0 },
      { type: 'square', size: 10, position: 'bottom-[20%] left-[5%]', color: 'fill-mint/30', delay: 0.3 },
      { type: 'star', size: 18, position: 'top-[45%] right-[15%]', color: 'fill-yellow/30', delay: 0.6 },
      { type: 'circle', size: 8, position: 'top-[30%] left-[12%]', color: 'fill-violet/30', delay: 0.9 },
      { type: 'donut', size: 14, position: 'bottom-[35%] right-[25%]', color: 'stroke-coral/30', delay: 1.2 },
      { type: 'squiggle', size: 24, position: 'top-[65%] left-[20%]', color: 'stroke-mint/30', delay: 1.5 },
      { type: 'circle', size: 6, position: 'bottom-[15%] right-[40%]', color: 'fill-yellow/30', delay: 1.8 },
      { type: 'square', size: 8, position: 'top-[80%] right-[10%]', color: 'fill-violet/30', delay: 2.1 },
    ],
  }

  const renderShape = (shape: typeof shapes.normal[0], index: number) => {
    const floatAnimation = reducedMotion ? {} : {
      y: [0, -8, 0],
      rotate: shape.type === 'star' ? [0, 15, 0] : [0, 5, 0],
    }

    const transition = {
      duration: 4 + index * 0.5,
      repeat: Infinity,
      ease: 'easeInOut' as const,
      delay: shape.delay,
    }

    switch (shape.type) {
      case 'circle':
        return (
          <motion.svg
            key={index}
            className={`absolute ${shape.position}`}
            width={shape.size}
            height={shape.size}
            viewBox="0 0 24 24"
            animate={floatAnimation}
            transition={transition}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" className={shape.color} />
          </motion.svg>
        )
      case 'square':
        return (
          <motion.svg
            key={index}
            className={`absolute ${shape.position}`}
            width={shape.size}
            height={shape.size}
            viewBox="0 0 24 24"
            animate={floatAnimation}
            transition={transition}
            aria-hidden="true"
          >
            <rect x="4" y="4" width="16" height="16" rx="3" className={shape.color} />
          </motion.svg>
        )
      case 'star':
        return (
          <motion.svg
            key={index}
            className={`absolute ${shape.position}`}
            width={shape.size}
            height={shape.size}
            viewBox="0 0 24 24"
            animate={floatAnimation}
            transition={transition}
            aria-hidden="true"
          >
            <path
              d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z"
              className={shape.color}
            />
          </motion.svg>
        )
      case 'donut':
        return (
          <motion.svg
            key={index}
            className={`absolute ${shape.position}`}
            width={shape.size}
            height={shape.size}
            viewBox="0 0 24 24"
            fill="none"
            animate={floatAnimation}
            transition={transition}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="8" className={shape.color} strokeWidth="2" />
          </motion.svg>
        )
      case 'squiggle':
        return (
          <motion.svg
            key={index}
            className={`absolute ${shape.position}`}
            width={shape.size}
            height={shape.size * 0.5}
            viewBox="0 0 48 24"
            fill="none"
            animate={floatAnimation}
            transition={transition}
            aria-hidden="true"
          >
            <path
              d="M2 12C2 12 8 4 14 12C20 20 26 4 32 12C38 20 44 12 44 12"
              className={shape.color}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </motion.svg>
        )
      default:
        return null
    }
  }

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`} aria-hidden="true">
      {shapes[density].map((shape, index) => renderShape(shape, index))}
    </div>
  )
}
