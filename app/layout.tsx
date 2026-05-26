import type { Metadata, Viewport } from 'next'
import { Inter, Instrument_Serif, DM_Sans } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { AccessibilityProvider } from '@/components/accessibility-provider'
import { ColorBlindnessFilters } from '@/components/color-blindness-filters'
import { Toaster } from '@/components/ui/sonner'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-instrument-serif',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'IncludEd - Learning, Adapted for Everyone',
  description: 'An AI-powered inclusive Learning Management System that transforms any document into accessible content for students with disabilities.',
  keywords: ['accessibility', 'learning', 'education', 'AI', 'inclusive', 'LMS', 'disabilities'],
  authors: [{ name: 'IncludEd' }],
  openGraph: {
    title: 'IncludEd - Learning, Adapted for Everyone',
    description: 'An AI-powered inclusive Learning Management System that transforms any document into accessible content.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FDF8F3' },
    { media: '(prefers-color-scheme: dark)', color: '#0F0E17' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body className={`${inter.variable} ${instrumentSerif.variable} ${dmSans.variable} font-sans antialiased bg-background`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          Skip to main content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          themes={['light', 'dark', 'high-contrast']}
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          <AccessibilityProvider>
            <ColorBlindnessFilters />
            {children}
          </AccessibilityProvider>
          <Toaster richColors />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
