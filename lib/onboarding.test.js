// Turn 14 — onboarding enforcement tests. Run with: npx vitest run lib/onboarding.test.js
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { needsOnboarding, isPublicPath } from './onboarding.js'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const ONBOARDED = { height: 175, weight: 70, fitnessGoal: 'Fat Loss' }

describe('needsOnboarding', () => {
  it('a complete profile does not need onboarding', () => {
    expect(needsOnboarding(ONBOARDED)).toBe(false)
  })

  it('missing height, weight or goal each trigger onboarding', () => {
    expect(needsOnboarding({ weight: 70, fitnessGoal: 'Fat Loss' })).toBe(true)
    expect(needsOnboarding({ height: 175, fitnessGoal: 'Fat Loss' })).toBe(true)
    expect(needsOnboarding({ height: 175, weight: 70 })).toBe(true)
    expect(needsOnboarding({})).toBe(true)
  })

  it('a null user never triggers a redirect (guard skips quietly)', () => {
    expect(needsOnboarding(null)).toBe(false)
    expect(needsOnboarding(undefined)).toBe(false)
  })

  it('a null calorie goal alone does NOT re-trigger onboarding', () => {
    // Goals are derived + saved by onboarding; a user mid-edit with a
    // null goal is onboarded, not lost.
    expect(needsOnboarding({ ...ONBOARDED, calorieGoal: null })).toBe(false)
  })

  it('demo accounts never trigger onboarding', () => {
    expect(needsOnboarding({ isDemo: true })).toBe(false)
    expect(needsOnboarding({ email: 'demo+abc123@nutriai.app' })).toBe(false)
    expect(needsOnboarding({ email: 'demo@nutriai.app' })).toBe(false)
    expect(needsOnboarding({ name: 'Demo Guest' })).toBe(false)
  })
})

describe('isPublicPath', () => {
  it('landing, auth, onboarding, legal and marketing pages are public', () => {
    for (const p of ['/', '/login', '/onboarding', '/forgot-password', '/reset-password',
      '/verify-email', '/privacy', '/terms', '/help', '/careers', '/certificates']) {
      expect(isPublicPath(p)).toBe(true)
    }
  })

  it('every app route is guarded — including the old bypasses', () => {
    for (const p of ['/dashboard', '/meal-logger', '/workout', '/meal-plan', '/profile',
      '/achievements', '/chatbot', '/coach', '/recap', '/barcode', '/recipe-maker',
      '/roadmap', '/quizzes', '/community']) {
      expect(isPublicPath(p)).toBe(false)
    }
  })

  it('trailing slashes do not slip past the guard', () => {
    expect(isPublicPath('/dashboard/')).toBe(false)
    expect(isPublicPath('/privacy/')).toBe(true)
  })
})

// Trial slice 2 — onboarding mobile-first (mockups 02 + 03, PLAN §4 rows 02–03).
// Source-level pins for the layout fixes: the gender "Other" clip, the dead
// band above the card, the in-card nav, and the literal-white borders that
// vanish in Light Mode. Flow/validation/math are covered by the behaviour
// tests above and lib/nutrition.test.js — this slice changes none of them.
describe('onboarding mobile-first layout (trial slice 2)', () => {
  const src = read('app/onboarding/page.jsx')

  it('gender/diet/pace pills wrap and flex — "Other" cannot clip at 390px', () => {
    expect(src).toContain('.ob-pillrow { display:flex; flex-wrap:wrap;')
    expect(src).toContain('.ob-pill { flex:1 1 90px; min-height:48px;')
    // The old step-1 row was `flex gap-3` with no wrap (the clip).
    expect(src).not.toContain('<div className="flex gap-3">')
    expect(src).not.toContain("px-4 py-2 rounded-lg transition-all")
  })

  it('no literal-white borders on unselected options (invisible in Light Mode)', () => {
    expect(src).not.toContain('border-white/10')
    expect(src).not.toContain('bg-white/10')
    expect(src).not.toContain('text-gray-')
    expect(src).not.toContain('text-red-400')
    // Unselected borders use the theme token instead.
    expect(src).toContain('border:1px solid var(--border)')
  })

  it('card is top-anchored, not vertically centred — no dead band above it', () => {
    expect(src).not.toContain('items-center justify-center')
    expect(src).not.toContain('max-w-[600px] w-full p-10')
    expect(src).toContain('.ob-main { flex:1; display:flex; flex-direction:column; padding:20px 16px 16px;')
  })

  it('Back/Continue live in a sticky bottom bar outside the card', () => {
    expect(src).toContain('.ob-actions { position:sticky; bottom:0;')
    expect(src).toContain('env(safe-area-inset-bottom)')
    expect(src).toContain('<div className="ob-actions">')
    expect(src).toContain('className="ob-continue"')
  })

  it('mission cards are a 2x2 grid with a gradient-border selected state', () => {
    expect(src).toContain('.ob-missions { display:grid; grid-template-columns:1fr 1fr;')
    expect(src).toContain('ob-mission--sel')
    expect(src).toContain('padding-box, var(--brand-gradient) border-box')
  })

  it('progress bar is in-flow at the top with theme-token dots', () => {
    expect(src).toContain('<div className="ob-progress">')
    expect(src).not.toContain('absolute top-0 left-0 right-0')
    expect(src).not.toContain('rgba(255,255,255,0.15)')
    // In-flow, but still positioned above the fixed ScenicBackdrop (z-index 0):
    // a static header would sit UNDER the backdrop veil and wash out.
    expect(src).toContain('.ob-progress { position:relative; z-index:1;')
  })

  it('flow, validation and maths are untouched by the layout slice', () => {
    for (const anchor of [
      'validateStep', 'finishOnboarding', 'computeTargets',
      'GOAL_MAP', 'DIET_MAP', 'ACTIVITY_MAP', 'auth.updateProfile',
      'weightApi.log', 'nutriai_onboarding_draft',
    ]) expect(src).toContain(anchor)
    expect(src).not.toContain('isMobile ?')
    expect(src).not.toContain('useIsMobile')
  })
})
