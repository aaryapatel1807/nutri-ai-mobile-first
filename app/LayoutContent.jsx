'use client'
import { useState, useEffect } from 'react'
import AppSidebar from '../components/shared/AppSidebar'
import MobileBottomNav from '../components/shared/MobileBottomNav'
import Navbar from '../components/shared/Navbar'
import PageWrapper from '../components/shared/PageWrapper'
import OnboardingGuard from '../components/shared/OnboardingGuard'
import { ThemeProvider } from '../components/shared/ThemeContext'
import { usePathname } from 'next/navigation'

const SIDEBAR_COLLAPSED_KEY = 'nutriai_sidebar_collapsed'

// Public routes render without the signed-in shell when signed out
// (mobile audit 18 Dec 2026: forgot/help/privacy/terms showed the full
// header + bottom nav to signed-out visitors). Signed-in users keep the
// shell. Session state starts unknown on public routes so the shell never
// flashes before we know.
const PUBLIC_ROUTES = new Set([
  '/', '/onboarding', '/forgot-password', '/reset-password',
  '/verify-email', '/help', '/privacy', '/terms',
])

export default function LayoutContent({ children }) {
  const pathname = usePathname()
  const isPublic = PUBLIC_ROUTES.has(pathname)
  const [hasSession, setHasSession] = useState(null)
  const hideLayout = pathname === '/' || pathname === '/onboarding' || (isPublic && hasSession !== true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    try {
      setHasSession(!!(localStorage.getItem('nutriai_token') || localStorage.getItem('nutriai_refresh')))
    } catch (e) { setHasSession(false) }
  }, [pathname])

  // Drawer must close on every route change (audit: it stayed open after
  // navigating from /recipe-maker, /chatbot, /workout).
  useEffect(() => { setSidebarOpen(false) }, [pathname])

  // Restore the user's sidebar preference (desktop collapse)
  useEffect(() => {
    try {
      if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1') setSidebarCollapsed(true)
    } catch (e) {}
  }, [])

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed(prev => {
      const next = !prev
      try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0') } catch (e) {}
      return next
    })
  }

  if (hideLayout) {
    return <ThemeProvider><OnboardingGuard />{children}</ThemeProvider>
  }

  return (
    <ThemeProvider>
      <OnboardingGuard />
      <AppSidebar
        mobileOpen={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
      />
      <Navbar
        onMenuClick={() => setSidebarOpen((open) => !open)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
      />
      {/* Turn 15: one-tap core destinations on mobile (≤768px). Hidden on
          desktop by CSS; the sidebar remains the desktop nav. */}
      <MobileBottomNav />
      <PageWrapper collapsed={sidebarCollapsed}>
        {children}
      </PageWrapper>
    </ThemeProvider>
  )
}
