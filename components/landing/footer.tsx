'use client'

import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Accessibility, Heart } from 'lucide-react'

const footerLinks = {
  product: [
    { label: 'Features', href: '/#features' },
    { label: 'How it Works', href: '/#how-it-works' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Documentation', href: '/docs' },
  ],
  accessibility: [
    { label: 'Accessibility Statement', href: '/accessibility' },
    { label: 'WCAG Compliance', href: '/wcag' },
    { label: 'Screen Reader Guide', href: '/screen-readers' },
    { label: 'Keyboard Navigation', href: '/keyboard' },
  ],
  company: [
    { label: 'About', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Careers', href: '/careers' },
    { label: 'Contact', href: '/contact' },
  ],
  legal: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
    { label: 'Cookies', href: '/cookies' },
  ],
}

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-1">
            <Logo showWordmark className="text-white" />
            <p className="mt-4 text-sm text-sidebar-foreground/60 max-w-xs">
              Making education accessible for everyone, everywhere.
            </p>
          </div>

          {/* Links Columns */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-sidebar-foreground/80 mb-4">
              Product
            </h3>
            <ul className="space-y-3">
              {footerLinks.product.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-sidebar-foreground/80 mb-4 flex items-center gap-2">
              <Accessibility className="w-4 h-4" />
              Accessibility
            </h3>
            <ul className="space-y-3">
              {footerLinks.accessibility.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-sidebar-foreground/80 mb-4">
              Company
            </h3>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-sidebar-foreground/80 mb-4">
              Legal
            </h3>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-sidebar-border flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-sidebar-foreground/60">
            &copy; {new Date().getFullYear()} IncludEd. All rights reserved.
          </p>
          <p className="text-sm text-sidebar-foreground/60 flex items-center gap-1">
            Made with <Heart className="w-4 h-4 text-coral fill-coral" /> for accessible education
          </p>
        </div>
      </div>
    </footer>
  )
}
