// Trial slice 7 — profile mobile-first pins. Run with: npx vitest run lib/profile-slice7.test.js
// Source-level pins (same pattern as lib/dashboard-slice3.test.js and
// lib/meal-logger-slice4.test.js): the slice is a layout + legibility
// change, so the assertions read the shipped source. Behaviour (profile
// edit/save, goals/targets, logout denylist, two-tap Delete Account) is
// pinned by presence of the exact mechanisms, not re-tested here.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const PAGE = () => read('app/profile/page.jsx')
const CSS = () => read('app/globals.css')

describe('Profile — banner name is legible in Light Mode (faint-text nit)', () => {
  it('the name is solid theme-token text, not a white→brand gradient clip', () => {
    // The old gradient started at white, so the name rendered very light
    // pink on the light banner and was barely readable.
    expect(PAGE()).toMatch(/color:'var\(--text-primary\)'/)
    expect(PAGE()).not.toMatch(/WebkitTextFillColor:'transparent'/)
    expect(PAGE()).not.toMatch(/linear-gradient\(135deg,white,/)
  })

  it('no literal text-gray-400/300 or bg-white/5 in the page', () => {
    expect(PAGE()).not.toMatch(/text-gray-400/)
    expect(PAGE()).not.toMatch(/text-gray-300/)
    expect(PAGE()).not.toMatch(/bg-white\/5/)
  })
})

describe('Profile — CSS-first, no desktop-first ternaries', () => {
  it('has no useIsMobile import and no isMobile ternary', () => {
    expect(PAGE()).not.toMatch(/useIsMobile/)
    expect(PAGE()).not.toMatch(/isMobile \?/)
  })

  it('the 2-col grids are a CSS class (1 col phones, 2 cols desktop)', () => {
    expect(PAGE().match(/className="pf-grid-2"/g).length).toBeGreaterThanOrEqual(6)
    expect(CSS()).toMatch(/\.pf-grid-2 \{[^}]*grid-template-columns:1fr/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.pf-grid-2 \{ grid-template-columns:1fr 1fr/)
  })

  it('the avatar grids are a CSS class (2 across phones, 4 desktop)', () => {
    expect(PAGE().match(/className="pf-grid-4"/g).length).toBe(2)
    expect(CSS()).toMatch(/\.pf-grid-4 \{[^}]*grid-template-columns:repeat\(2,1fr\)/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.pf-grid-4 \{ grid-template-columns:repeat\(4,1fr\)/)
  })

  it('the hero identity row stacks on phones (no 56px pad under the avatar)', () => {
    expect(PAGE()).toMatch(/className="pf-hero-row"/)
    expect(PAGE().match(/className="pf-hero-pad"/g).length).toBe(3)
    expect(CSS()).toMatch(/\.pf-hero-pad \{ padding-top:0; \}/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.pf-hero-pad \{ padding-top:56px; \} \}/)
  })

  it('no inline <style> tag in the page (globals.css route)', () => {
    expect(PAGE()).not.toMatch(/^\s*<style>/m)
  })
})

describe('Profile — avatar modal is a bottom sheet on phones', () => {
  it('the modal uses the sheet classes, not the hardcoded dark panel', () => {
    expect(PAGE()).toMatch(/className="pf-modal-wrap"/)
    expect(PAGE()).toMatch(/className="pf-modal"/)
    expect(PAGE()).toMatch(/className="pf-modal-pad"/)
    expect(PAGE()).not.toMatch(/background:'rgba\(10,10,18,0\.99\)'/)
  })

  it('CSS anchors the sheet to the bottom on phones, centres on desktop', () => {
    expect(CSS()).toMatch(/\.pf-modal-wrap \{ align-items:flex-end/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.pf-modal-wrap \{ align-items:center/)
    expect(CSS()).toMatch(/\.pf-modal \{ background:var\(--glass-bg\); border-radius:24px 24px 0 0/)
    expect(CSS()).toMatch(/html\[data-theme="dark"\] \.pf-modal \{ background:rgba\(10,10,18,0\.99\)/)
  })
})

describe('Profile — identity card, tabs and Danger Zone (mockup 08)', () => {
  it('the hero has the avatar, the name, the @handle and Edit', () => {
    expect(PAGE()).toMatch(/setShowAvatarModal\(true\)/)
    expect(PAGE()).toMatch(/@\{profile\.username/)
    expect(PAGE()).toMatch(/✏️ Edit Profile/)
  })

  it('the settings tabs cover Appearance, Goals and Connected', () => {
    expect(PAGE()).toMatch(/id:'appearance', label:'🎨 Appearance'/)
    expect(PAGE()).toMatch(/id:'goals',      label:'🎯 Goals & Diet'/)
    expect(PAGE()).toMatch(/id:'apps',       label:'🔗 Connected Apps'/)
    expect(PAGE()).toMatch(/setModeTheme\(t\.id\)/)
    expect(PAGE()).toMatch(/Google Fit/)
  })

  it('Danger Zone is present with Export, Reset All Data and Delete Account', () => {
    expect(PAGE()).toMatch(/⚠️ Danger Zone/)
    expect(PAGE()).toMatch(/handleExportData/)
    expect(PAGE()).toMatch(/handleResetAllData/)
    expect(PAGE()).toMatch(/Delete account/)
  })
})

describe('Profile — editing, logout and Delete Account behaviour preserved', () => {
  it('edit/save/cancel with a snapshot, and the save calls the API', () => {
    expect(PAGE()).toMatch(/const startEdit = \(\) => \{ editSnapshot\.current = \{ \.\.\.profile \}/)
    expect(PAGE()).toMatch(/auth\.updateProfile\(payload\)/)
    expect(PAGE()).toMatch(/setSaved\(true\); setEditMode\(false\)/)
  })

  it('Delete Account is two-tap, then deletes, logs out and lands on sign-in', () => {
    expect(PAGE()).toMatch(/if \(!deleteArmed\) \{/)
    expect(PAGE()).toMatch(/Tap again to confirm/)
    expect(PAGE()).toMatch(/await auth\.deleteAccount\(\)/)
    expect(PAGE()).toMatch(/await auth\.logout\(\)/)
    expect(PAGE()).toMatch(/window\.location\.href = '\/'/)
  })

  it('weight entries stay editable + deletable (Turn 14)', () => {
    expect(PAGE()).toMatch(/weightApi\.update\(id, kg\)/)
    expect(PAGE()).toMatch(/weightApi\.remove\(id\)/)
  })
})
