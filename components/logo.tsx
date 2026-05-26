'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'

interface LogoProps {
  collapsed?: boolean
  className?: string
  showWordmark?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Single root link — avoids nesting `<a>` inside another link. Default `/`. */
  href?: string
}

export function Logo({
  collapsed = false,
  className = '',
  showWordmark = true,
  size = 'md',
  href = '/',
}: LogoProps) {
  const sizeClass = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10'

  return (
    <Link href={href} className={`flex items-center gap-3 ${className}`}>
      {/* Logo Mark - Geometric gradient "IE" */}
      <motion.div
        className={`relative flex items-center justify-center rounded-xl overflow-hidden ${sizeClass}`}
        style={{
          background: 'linear-gradient(135deg, #5B4FE9 0%, #FF7B6B 50%, #4ECDC4 100%)',
        }}
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      >
        <svg
          viewBox="0 0 40 40"
          className="w-full h-full"
          aria-hidden="true"
        >
          {/* Abstract representation of accessibility/inclusion */}
          <circle cx="12" cy="20" r="6" fill="white" fillOpacity="0.9" />
          <circle cx="28" cy="20" r="6" fill="white" fillOpacity="0.9" />
          <path
            d="M12 20 Q20 10 28 20 Q20 30 12 20"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeOpacity="0.7"
          />
        </svg>
      </motion.div>
      
      {/* Wordmark */}
      {showWordmark && !collapsed && (
        <motion.span
          className="text-xl font-semibold tracking-tight text-foreground"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
        >
          Includ<span className="text-primary">Ed</span>
        </motion.span>
      )}
    </Link>
  )
}
