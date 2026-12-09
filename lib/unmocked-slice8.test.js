// Trial slice 8 — unmocked screens mobile-first pins. Run with:
// npx vitest run lib/unmocked-slice8.test.js
// Source-level pins (same pattern as lib/profile-slice7.test.js): the slice
// is a layout + legibility change, so the assertions read the shipped
// source. Behaviour (meal-plan tabs, barcode lookup/log, achievements XP,
// recipe AI match, community post/kudos/delete, recap maths, auth flows)
// is unchanged by design and pinned by presence of the exact mechanisms.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const CSS = () => read('app/globals.css')
const PAGE = (rel) => read(rel)

const SLICE_FILES = [
  'app/meal-plan/page.jsx',
  'app/barcode/page.jsx',
  'app/achievements/page.jsx',
  'app/roadmap/page.jsx',
  'app/certificates/page.jsx',
  'app/recipe-maker/page.jsx',
  'app/community/page.jsx',
  'app/recap/page.jsx',
  'app/help/page.jsx',
  'app/privacy/page.jsx',
  'app/terms/page.jsx',
  'app/forgot-password/page.jsx',
  'app/reset-password/page.jsx',
  'app/verify-email/page.jsx',
  'app/quizzes/page.jsx',
]

describe('Slice 8 — no faint literal greys left on the unmocked screens', () => {
  it.each(SLICE_FILES)('%s has no literal text-gray-400/300/500 or bg-white/5', (f) => {
    const src = PAGE(f)
    expect(src).not.toMatch(/text-gray-400/)
    expect(src).not.toMatch(/text-gray-300/)
    expect(src).not.toMatch(/text-gray-500/)
    expect(src).not.toMatch(/bg-white\/5/)
    expect(src).not.toMatch(/border-white\/10/)
  })

  it.each(SLICE_FILES)('%s has no literal dark-grey hex text (#374151 / #4B5563 / #1F2937)', (f) => {
    const src = PAGE(f)
    expect(src).not.toMatch(/#374151/)
    expect(src).not.toMatch(/#4B5563/)
    expect(src).not.toMatch(/#1F2937/)
  })

  it('legal bold labels use the theme token, not white (invisible on light paper)', () => {
    for (const f of ['app/help/page.jsx', 'app/privacy/page.jsx']) {
      expect(PAGE(f)).not.toMatch(/color: '#fff'/)
      expect(PAGE(f)).toMatch(/color: 'var\(--text-primary\)'/)
    }
  })
})

describe('Slice 8 — achievements faint-text fix (the "Reach 500 XP" audit finding)', () => {
  it('locked badge cards are glass, not near-black slabs with dark-grey text', () => {
    const src = PAGE('app/achievements/page.jsx')
    expect(src).not.toMatch(/rgba\(10,10,18,0\.8\)/)
    expect(src).not.toMatch(/rgba\(10,10,18,0\.95\)/)
    expect(src).toMatch(/background: badge\.unlocked \? rarity\.bg : 'var\(--bg-card\)'/)
  })

  it('unlocked badge names are theme-token text, not white on a 10% tint', () => {
    const src = PAGE('app/achievements/page.jsx')
    expect(src).not.toMatch(/badge\.unlocked \? 'white'/)
    expect(src).not.toMatch(/selectedBadge\.unlocked \? 'white'/)
    expect(src).toMatch(/badge\.unlocked \? 'var\(--text-primary\)' : 'var\(--text-muted\)'/)
  })

  it('challenge rows keep real derived progress (no invented numbers added)', () => {
    const src = PAGE('app/achievements/page.jsx')
    expect(src).toMatch(/progress: Math\.min\(userXP, 500\)/)
    expect(src).toMatch(/progress: Math\.min\(streak, 7\)/)
  })

  it('no plan/recipe accent is the near-invisible pale tint #B5E5F2 (used as tag + stat text)', () => {
    // #B5E5F2 on white glass is ~1.3:1 — the Vegetarian Power card and the
    // Avocado Egg Toast card both rendered their tags + kcal value in it.
    // Both now use pop-lime-deep #7AA81E (green identity, ~3.1:1 bold).
    expect(PAGE('lib/meal-plans.js')).not.toMatch(/#B5E5F2/)
    expect(PAGE('app/recipe-maker/page.jsx')).not.toMatch(/#B5E5F2/)
    expect(PAGE('lib/meal-plans.js')).toMatch(/color:'#7AA81E'/)
    expect(PAGE('app/recipe-maker/page.jsx')).toMatch(/color:'#7AA81E'/)
  })
})

describe('Slice 8 — CSS-first, no desktop-first ternaries in the rebuilt pages', () => {
  it('meal-plan, recipe-maker and barcode have no useIsMobile import or isMobile ternary', () => {
    for (const f of ['app/meal-plan/page.jsx', 'app/recipe-maker/page.jsx', 'app/barcode/page.jsx']) {
      expect(PAGE(f)).not.toMatch(/useIsMobile/)
      expect(PAGE(f)).not.toMatch(/isMobile \?/)
    }
  })

  it('achievements keeps useIsMobile only for the desktop sidebar offset, not for layout', () => {
    const src = PAGE('app/achievements/page.jsx')
    expect(src).toMatch(/if \(isMobile\) return 0/)
    expect(src).not.toMatch(/isMobile \? '1fr'/)
    expect(src).toMatch(/className="s8-grid-1-320"/)
  })

  it('the s8 grid classes exist in globals.css (1 col phones, multi-col desktop)', () => {
    const css = CSS()
    for (const rule of [
      '.s8-grid-1-2 { grid-template-columns:1fr; }',
      '.s8-grid-2-1 { grid-template-columns:1fr; }',
      '.s8-grid-3 { grid-template-columns:1fr; }',
      '.s8-grid-2 { grid-template-columns:1fr; }',
      '.s8-grid-4 { grid-template-columns:repeat(2,1fr); }',
      '.s8-grid-5 { grid-template-columns:repeat(2,1fr); }',
      '.s8-grid-1-320 { grid-template-columns:1fr; }',
    ]) expect(css).toContain(rule)
    expect(css).toMatch(/@media \(min-width:769px\) \{[\s\S]*?\.s8-grid-3 \{ grid-template-columns:repeat\(3,1fr\)/)
    expect(css).toMatch(/@media \(min-width:900px\) \{ \.s8-grid-1-320 \{ grid-template-columns:1fr 320px/)
  })

  it('the plan / recipe / badge modals are bottom sheets on phones', () => {
    const css = CSS()
    expect(css).toMatch(/@media \(max-width:768px\) \{\s*\.s8-sheet-overlay \{ align-items:flex-end !important/)
    expect(css).toMatch(/\.s8-sheet-card \{ border-radius:24px 24px 0 0 !important/)
    for (const f of ['app/meal-plan/page.jsx', 'app/recipe-maker/page.jsx', 'app/achievements/page.jsx']) {
      expect(PAGE(f)).toMatch(/className="s8-sheet-overlay"/)
      expect(PAGE(f)).toMatch(/className="s8-sheet-card"/)
    }
  })

  it('community + barcode bare headers sit above the ScenicBackdrop veil (position + z-index)', () => {
    // Caught in the slice-8 screenshots: both headers rendered as faint
    // ghosts — the fixed backdrop paints over static in-flow text. The
    // glass cards were unaffected (own background), only bare text.
    expect(PAGE('app/community/page.jsx')).toMatch(/<header style=\{\{[^}]*position: 'relative', zIndex: 1/)
    expect(PAGE('app/barcode/page.jsx')).toMatch(/style=\{\{ marginBottom: '28px', position: 'relative', zIndex: 1 \}\}/)
  })

  it('no inline <style> tag in the touched pages (globals.css route)', () => {
    for (const f of SLICE_FILES) {
      expect(PAGE(f)).not.toMatch(/^\s*<style>/m)
    }
  })
})

describe('Slice 8 — behaviour preserved', () => {
  it('redirects for /quizzes and /certificates are kept in next.config.js', () => {
    const cfg = read('next.config.js')
    expect(cfg).toMatch(/source: '\/certificates', destination: '\/achievements'/)
    expect(cfg).toMatch(/source: '\/quizzes', destination: '\/dashboard'/)
  })

  it('chatbot was NOT rebuilt in this slice — its slice-5 .cb-* classes are intact', () => {
    const css = CSS()
    expect(css).toMatch(/\.cb-chat \{/)
    expect(css).toMatch(/\.cb-composer \{/)
    expect(PAGE('app/chatbot/page.jsx')).toMatch(/cb-chat/)
  })

  it('meal-plan still starts/saves plans, barcode still looks up/logs, community still posts', () => {
    expect(PAGE('app/meal-plan/page.jsx')).toMatch(/startPlan\(selectedPlan\)/)
    expect(PAGE('app/meal-plan/page.jsx')).toMatch(/savePlan\(selectedPlan\)/)
    expect(PAGE('app/barcode/page.jsx')).toMatch(/api\.get\(`\/api\/barcode\/\$\{clean\}`\)/)
    expect(PAGE('app/barcode/page.jsx')).toMatch(/api\.post\('\/api\/barcode\/log'/)
    expect(PAGE('app/community/page.jsx')).toMatch(/api\.post\('\/api\/posts'/)
    expect(PAGE('app/community/page.jsx')).toMatch(/api\.delete\(`\/api\/posts\/\$\{id\}`\)/)
  })

  it('auth flows unchanged: forgot/reset still call the same endpoints, verify still consumes the token', () => {
    expect(PAGE('app/forgot-password/page.jsx')).toMatch(/auth\.forgotPassword\(email\.trim\(\)\)/)
    expect(PAGE('app/reset-password/page.jsx')).toMatch(/auth\.resetPassword\(token, pw\)/)
    expect(PAGE('app/verify-email/page.jsx')).toMatch(/auth\.verifyEmail\(token\)/)
  })

  it('recipe detail modal: the photo is a banner ABOVE the header row, not a width:100% flex child pushing the name off-screen', () => {
    const src = PAGE('app/recipe-maker/page.jsx')
    // The header flex row must not contain the image any more.
    const headerIdx = src.indexOf('{/* Header */}')
    const headerRow = src.slice(headerIdx, headerIdx + 2500)
    // No <img> inside the header flex row (the emoji fallback
    // `{!selected.image && ...}` legitimately stays there).
    expect(headerRow).not.toMatch(/<img/)
    expect(src.indexOf('<h2', headerIdx)).toBeGreaterThan(headerIdx)
    // The banner image still renders, before the header row.
    expect(src.indexOf("selected.image && (")).toBeLessThan(headerIdx)
  })

  it('a 401 with no stored token does NOT bounce a signed-out visitor home (slice-8 fix)', () => {
    // The Navbar mounts on every page except / and /onboarding and calls
    // /api/stats + /api/meals/today on mount; signed-out, those 401, and
    // the old interceptor redirected to / unconditionally — so no
    // signed-out visitor could ever stay on /forgot-password,
    // /reset-password, /verify-email, /help, /privacy or /terms.
    // A real expired session (a token existed) still redirects home.
    const src = PAGE('lib/api.js')
    expect(src).toMatch(/hadSession = !!\(localStorage\.getItem\(TOKEN_KEY\) \|\| localStorage\.getItem\(REFRESH_KEY\)\)/)
    expect(src).toMatch(/if \(typeof window !== 'undefined' && hadSession\)/)
    expect(src).toMatch(/window\.location\.href = '\/'/)
  })
})
