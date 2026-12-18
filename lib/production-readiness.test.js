// Production-readiness fix pass (18 Dec 2026) — source-level pins, same
// pattern as the trial's slice tests. Run: npx vitest run lib/production-readiness.test.js
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

describe('production readiness', () => {
  it('401 with no stored session does not bounce signed-out visitors home', () => {
    const src = read('lib/api.js')
    expect(src).toMatch(/hadSession = !!\(localStorage\.getItem\(TOKEN_KEY\) \|\| localStorage\.getItem\(REFRESH_KEY\)\)/)
    expect(src).toMatch(/if \(typeof window !== 'undefined' && hadSession\)/)
  })

  it('onboarding has a log-out escape that revokes via auth.logout', () => {
    const src = read('app/onboarding/page.jsx')
    expect(src).toMatch(/handleLogout/)
    expect(src).toMatch(/await auth\.logout\(\)/)
    expect(src).toMatch(/Log out/)
  })

  it('switching auth mode clears the stored auth error (no stale password message)', () => {
    const src = read('app/page.jsx')
    const toggle = src.slice(src.indexOf('const toggleMode'), src.indexOf('const toggleMode') + 600)
    expect(toggle).toMatch(/sessionStorage\.removeItem\('nutriai_auth_error'\)/)
  })

  it('workout Log bar collapses on scroll down and the pill only expands', () => {
    const src = read('app/workout/page.jsx')
    expect(src).toMatch(/logbarCollapsed/)
    expect(src).toMatch(/delta > 24\) \{ setLogbarCollapsed\(true\)/)
    expect(src).toMatch(/delta < -24\) \{ setLogbarCollapsed\(false\)/)
    const pill = src.slice(src.indexOf('wo-logbar-pill'), src.indexOf('wo-logbar-pill') + 400)
    expect(pill).toMatch(/setLogbarCollapsed\(false\)/)
    expect(pill).not.toMatch(/doneExercise|finishWorkout/)
    const css = read('app/globals.css')
    expect(css).toMatch(/\.wo-logbar-collapsed/)
    // Sidebar-aware: fixed bar starts after the 260px sidebar on desktop
    // and is width-capped instead of spanning the whole viewport.
    expect(css).toMatch(/--sidebar-w: 260px/)
    expect(css).toMatch(/left:calc\(var\(--sidebar-w, 0px\) \+ 16px\)/)
    expect(css).toMatch(/max-width:760px/)
  })

  it('mobile audit blockers: public shell, auth aliases, 768 single-nav, drawer above nav', () => {
    const layout = read('app/LayoutContent.jsx')
    expect(layout).toMatch(/PUBLIC_ROUTES/)
    expect(layout).toMatch(/'\/forgot-password', '\/reset-password'/)
    expect(layout).toMatch(/setSidebarOpen\(false\) \}, \[pathname\]\)/)
    for (const alias of ['signin', 'signup', 'register']) {
      expect(read(`app/${alias}/page.jsx`)).toMatch(/redirect\('\/'\)/)
    }
    expect(read('lib/useIsMobile.js')).toMatch(/breakpoint = 767/)
    const css = read('app/globals.css')
    expect(css).toMatch(/@media \(min-width:768px\) \{ \.mobile-bottom-nav \{ display: none; \} \}/)
    expect(css).not.toMatch(/min-width: ?769px/)
    expect(read('components/shared/AppSidebar.tsx')).toMatch(/zIndex: isMobile \? 130 : 100/)
  })

  it('baseline security headers are configured', () => {
    const src = read('next.config.js')
    expect(src).toMatch(/X-Content-Type-Options/)
    expect(src).toMatch(/X-Frame-Options/)
    expect(src).toMatch(/Referrer-Policy/)
    expect(src).toMatch(/camera=\(self\)/)
  })
})
