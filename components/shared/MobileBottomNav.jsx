'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, UtensilsCrossed, Brain, User, Plus } from 'lucide-react'

// Turn 15 — mobile bottom nav. Before this, small viewports only had the
// hamburger drawer (two taps for every destination). Desktop is untouched:
// the CSS in globals.css (.mobile-bottom-nav) hides this above 768px and
// the sidebar stays the desktop nav.
// Trial slice 3 — the one deliberate navigation change (mockup 04, PLAN
// §3, approved by Aarya): Dashboard, Meals, RAISED CENTRE "+" Log, Coach,
// Profile. The centre button opens /meal-logger in one tap — "Log Meal"
// used to be two taps away (bottom nav "Meals" points at /meal-plan, not
// the logger; audit pain point 5). "Workout" leaves the nav; it stays
// reachable from the dashboard quick actions and the hamburger drawer.
const ITEMS = [
  { label: 'Dashboard', href: '/dashboard', Icon: LayoutDashboard },
  { label: 'Meals', href: '/meal-plan', Icon: UtensilsCrossed },
  { label: 'Log', href: '/meal-logger', Icon: Plus, center: true },
  { label: 'Coach', href: '/coach', Icon: Brain },
  { label: 'Profile', href: '/profile', Icon: User },
]

export default function MobileBottomNav() {
  const pathname = usePathname()
  return (
    <nav className="mobile-bottom-nav" aria-label="Primary">
      {ITEMS.map(({ label, href, Icon, center }) => (
        <Link key={href} href={href} className={center ? 'mbn-log' : undefined}
          data-active={pathname === href} aria-current={pathname === href ? 'page' : undefined}
          aria-label={center ? 'Log a meal' : undefined}>
          {center ? (
            <span className="mbn-log-btn" aria-hidden="true"><Icon /></span>
          ) : (
            <Icon />
          )}
          {label}
        </Link>
      ))}
    </nav>
  )
}
