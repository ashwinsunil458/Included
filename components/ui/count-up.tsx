'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, motion, useSpring, useTransform } from 'framer-motion'
import { useAccessibility } from '@/components/accessibility-provider'

interface CountUpProps {
  end: number
  duration?: number
  prefix?: string
  suffix?: string
  className?: string
  decimals?: number
}

export function CountUp({ 
  end, 
  duration = 2, 
  prefix = '', 
  suffix = '',
  className = '',
  decimals = 0,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })
  const { reducedMotion } = useAccessibility()
  const [displayValue, setDisplayValue] = useState(0)

  const springValue = useSpring(0, {
    duration: reducedMotion ? 0 : duration * 1000,
  })

  const rounded = useTransform(springValue, (latest) => {
    return decimals > 0 ? latest.toFixed(decimals) : Math.round(latest)
  })

  useEffect(() => {
    if (isInView) {
      springValue.set(end)
    }
  }, [isInView, springValue, end])

  useEffect(() => {
    const unsubscribe = rounded.on('change', (latest) => {
      setDisplayValue(typeof latest === 'string' ? parseFloat(latest) : latest)
    })
    return unsubscribe
  }, [rounded])

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}
    >
      {prefix}
      {decimals > 0 ? displayValue.toFixed(decimals) : displayValue.toLocaleString()}
      {suffix}
    </motion.span>
  )
}
