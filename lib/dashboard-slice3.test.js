// Trial slice 3 — dashboard + mobile nav pins. Run with: npx vitest run lib/dashboard-slice3.test.js
// Source-level pins (same pattern as lib/onboarding.test.js): the slice is
// a layout/navigation change, so the assertions read the shipped source.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const NAV = () => read('components/shared/MobileBottomNav.jsx')
const NAVBAR = () => read('components/shared/Navbar.jsx')
const DASH = () => read('app/dashboard/page.jsx')
const WRAPPER = () => read('components/shared/PageWrapper.jsx')
const CSS = () => read('app/globals.css')

describe('MobileBottomNav — raised centre Log button (mockup 04)', () => {
  it('has exactly Dashboard, Meals, Log, Coach, Profile in that order', () => {
    const items = [...NAV().matchAll(/label: '(\w+)'/g)].map(m => m[1])
    expect(items).toEqual(['Dashboard', 'Meals', 'Log', 'Coach', 'Profile'])
  })

  it('the centre Log item opens /meal-logger in one tap (audit pain point 5)', () => {
    expect(NAV()).toMatch(/label: 'Log', href: '\/meal-logger'/)
    expect(NAV()).toMatch(/center: true/)
  })

  it('Meals still points at /meal-plan, not the logger', () => {
    expect(NAV()).toMatch(/label: 'Meals', href: '\/meal-plan'/)
  })

  it('Workout leaves the nav (dashboard quick actions + drawer keep it)', () => {
    expect(NAV()).not.toMatch(/label: 'Workout'/)
    expect(NAV()).not.toMatch(/href: '\/workout'/)
  })

  it('the centre item renders a raised gradient circle with the Plus icon', () => {
    expect(NAV()).toMatch(/className="mbn-log-btn"/)
    expect(NAV()).toMatch(/Icon: Plus|Plus \}/)
    expect(CSS()).toMatch(/\.mbn-log-btn \{[^}]*width: 56px/)
    expect(CSS()).toMatch(/\.mbn-log-btn \{[^}]*margin-top: -30px/)
  })

  it('nav targets are >=48px', () => {
    expect(CSS()).toMatch(/\.mobile-bottom-nav a \{[^}]*min-height: 48px/)
  })
})

describe('Navbar — one greeting only (audit pain point 2)', () => {
  it('the title greeting is hidden on mobile via CSS, not a JS ternary', () => {
    expect(NAVBAR()).toMatch(/className="navbar-greeting"/)
    expect(CSS()).toMatch(/@media \(max-width:767px\) \{ \.navbar-greeting \{ display: none; \} \.db-bell-profile \{ display: none !important; \} \}/)
    expect(NAVBAR()).not.toMatch(/isMobile \? '0\.95rem'/)
  })

  it('the desktop greeting + AI tip are kept', () => {
    expect(NAVBAR()).toMatch(/\{getGreeting\(\)\}, \{userName/)
    expect(NAVBAR()).toMatch(/\{tip && \(/)
  })
})

describe('Dashboard — mockup 04 layout', () => {
  it('exactly one greeting call site, with no entrance fade on the header', () => {
    expect(DASH().match(/\{getGreeting\(\)\},/g)?.length).toBe(1)
    expect(DASH()).not.toMatch(/initial=\{\{ opacity: 0, y: -16 \}\}/)
    expect(DASH()).toMatch(/className="db-greeting"/)
  })

  it('hero calorie ring + macro bars live in one card, stats stack 1x4 on phones', () => {
    expect(DASH()).toMatch(/className="db-hero"/)
    expect(DASH()).toMatch(/heroRingGrad/)
    expect(DASH()).toMatch(/className="db-stats"/)
    expect(DASH()).toMatch(/className="db-stat"/)
    expect(DASH()).toMatch(/className="db-stat-body"/)
    expect(CSS()).toMatch(/\.db-stats \{ display:grid; grid-template-columns:1fr;/)
    expect(CSS()).toMatch(/\.db-stat-body \{ display:block; \}/)
  })

  it("today's meals list sits under the stats (mockup order)", () => {
    const hero = DASH().indexOf('db-hero"')
    const stats = DASH().indexOf('db-stats"')
    const meals = DASH().indexOf(">Today's meals</span>")
    const main = DASH().indexOf('db-main"')
    expect(hero).toBeGreaterThan(-1)
    expect(stats).toBeGreaterThan(hero)
    expect(meals).toBeGreaterThan(stats)
    expect(main).toBeGreaterThan(meals)
  })

  it('no isMobile ternaries remain in the dashboard (CSS-first layout)', () => {
    expect(DASH()).not.toMatch(/isMobile \?/)
    expect(DASH()).not.toMatch(/useIsMobile/)
  })

  it('Weight card uses a thin sparkline, not the solid-block bar chart (audit nit 10)', () => {
    expect(DASH()).not.toMatch(/<BarChart/)
    expect(DASH()).not.toMatch(/BarChart, Bar, Cell/)
    expect(DASH()).toMatch(/weightSpark/)
    expect(DASH()).toMatch(/<polyline/)
  })

  it('layout CSS lives in globals.css, not a <style> tag (no hydration mismatch)', () => {
    expect(DASH()).not.toMatch(/<style>/)
    expect(CSS()).toMatch(/\.db-hero \{/)
    expect(CSS()).toMatch(/\.db-stats > \* \{ min-width:0; \}/)
  })
})

describe('PageWrapper — CSS-first frame', () => {
  it('has no useIsMobile import and clears the raised nav button', () => {
    expect(WRAPPER()).not.toMatch(/import useIsMobile/)
    expect(WRAPPER()).not.toMatch(/<style>\{/)
    expect(CSS()).toMatch(/\.pw-root \{ --sidebar-w: 0px; padding: 64px 0 96px;/)
    expect(WRAPPER()).toMatch(/data-collapsed/)
  })
})
