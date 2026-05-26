'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MeshGradient } from '@/components/decorative/mesh-gradient'
import { useAccessibility } from '@/components/accessibility-provider'

export function CTASection() {
  const [email, setEmail] = useState('')
  const { reducedMotion } = useAccessibility()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Handle signup
  }

  return (
    <section className="relative py-24 overflow-hidden">
      <MeshGradient variant="aurora" />
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-violet/90 to-coral/90" />

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.5 }}
        >
          {/* Badge */}
          <motion.div
            className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-sm px-4 py-1.5 text-sm font-medium text-white mb-6"
            animate={reducedMotion ? {} : {
              boxShadow: [
                '0 0 0 0 rgba(255,255,255,0.4)',
                '0 0 20px 4px rgba(255,255,255,0.1)',
                '0 0 0 0 rgba(255,255,255,0.4)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-4 h-4" />
            Start learning today
          </motion.div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Ready to learn without{' '}
            <span className="font-serif italic">limits</span>?
          </h2>
          <p className="mt-4 text-lg text-white/80 max-w-2xl mx-auto">
            Join thousands of students who are already learning with accessible content.
            Get started for free, no credit card required.
          </p>

          {/* Email Form */}
          <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-14 rounded-2xl bg-white/20 border-white/30 text-white placeholder:text-white/60 backdrop-blur-sm focus:bg-white/30"
              aria-label="Email address"
            />
            <Button
              type="submit"
              size="lg"
              className="h-14 px-8 rounded-2xl bg-white text-primary hover:bg-white/90 font-semibold shadow-xl"
            >
              Start Free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>

          {/* Trust text */}
          <p className="mt-6 text-sm text-white/60">
            Free forever for students. No credit card required.
          </p>
        </motion.div>
      </div>
    </section>
  )
}
