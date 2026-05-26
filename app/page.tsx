import { LandingHeader } from '@/components/landing/header'
import { Hero } from '@/components/landing/hero'
import { DisabilityCards } from '@/components/landing/disability-cards'
import { HowItWorks } from '@/components/landing/how-it-works'
import { FeatureBento } from '@/components/landing/feature-bento'
import { StatsStrip } from '@/components/landing/stats-strip'
import { CTASection } from '@/components/landing/cta-section'
import { Footer } from '@/components/landing/footer'

export default function LandingPage() {
  return (
    <>
      <LandingHeader />
      <main id="main-content">
        <Hero />
        <DisabilityCards />
        <HowItWorks />
        <FeatureBento />
        <StatsStrip />
        <CTASection />
      </main>
      <Footer />
    </>
  )
}
