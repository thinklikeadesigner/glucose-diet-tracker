'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/log/glucose', label: 'Log Glucose' },
  { href: '/log/meal', label: 'Log Meal' },
  { href: '/log/insulin', label: 'Log Insulin' },
  { href: '/import', label: 'Import' },
  { href: '/insights', label: 'Insights' },
  { href: '/history', label: 'History' },
]

export function Nav() {
  const pathname = usePathname()
  return (
    <nav className="border-b border-border bg-background">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex h-14 items-center gap-6">
          <span className="font-semibold text-foreground">GlucoseTracker</span>
          <div className="flex gap-4 overflow-x-auto">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap text-sm transition-colors hover:text-foreground ${
                  pathname === link.href
                    ? 'text-foreground font-medium'
                    : 'text-muted-foreground'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
