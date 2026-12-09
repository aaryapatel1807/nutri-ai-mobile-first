// Trial slice 4 — meal logger mobile-first pins. Run with: npx vitest run lib/meal-logger-slice4.test.js
// Source-level pins (same pattern as lib/dashboard-slice3.test.js): the slice is
// a layout change, so the assertions read the shipped source. Behaviour
// (Turn 21 idempotency, Turn 24 CORS, delete-stays-deleted) is pinned by
// presence of the exact mechanisms, not re-tested here.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const PAGE = () => read('app/meal-logger/page.jsx')
const CSS = () => read('app/globals.css')

describe('Meal logger — search-first layout (mockup 05)', () => {
  it('the search bar lives on the page, not in a modal', () => {
    expect(PAGE()).toMatch(/aria-label="Search foods"/)
    expect(PAGE()).toMatch(/placeholder="Search foods — try Jeera Rice"/)
    // The old search modal is gone: no showSearch state, no centred
    // modal panel for search.
    expect(PAGE()).not.toMatch(/showSearch/)
    expect(PAGE()).toMatch(/browseOpen/)
  })

  it('has meal-type chips in mockup order with the Snacks label', () => {
    expect(PAGE()).toMatch(/MEAL_TYPES = \['Breakfast', 'Lunch', 'Snack', 'Dinner'\]/)
    expect(PAGE()).toMatch(/Snack: 'Snacks'/)
    expect(PAGE()).toMatch(/className="ml-chips"/)
    expect(CSS()).toMatch(/\.ml-chips \{[^}]*flex-wrap:wrap/)
  })

  it('has a "Today so far" progress card, not the old "Total Today" card', () => {
    expect(PAGE()).toMatch(/Today so far/)
    expect(PAGE()).not.toMatch(/Total Today/)
    expect(PAGE()).toMatch(/className="glass ml-card ml-today"/)
    expect(CSS()).toMatch(/\.ml-today-bar \{[^}]*height:10px/)
  })

  it('food rows have a + button and a 48px-scale layout', () => {
    expect(PAGE()).toMatch(/className="ml-plus-btn"/)
    expect(CSS()).toMatch(/\.ml-plus-btn \{[^}]*width:44px; height:44px/)
    expect(CSS()).toMatch(/\.ml-food-row \{[^}]*min-height:68px/)
  })

  it('has a sticky gradient log bar at thumb reach', () => {
    expect(PAGE()).toMatch(/className="ml-sticky-bar"/)
    expect(PAGE()).toMatch(/Log to \{MEAL_LABELS\[activeMeal\]\}/)
    expect(CSS()).toMatch(/\.ml-sticky-bar \{[^}]*position:fixed;[^}]*bottom:calc\(76px \+ env\(safe-area-inset-bottom\)\)/)
    expect(CSS()).toMatch(/\.ml-sticky-btn \{[^}]*background:var\(--brand-gradient\)/)
    // Desktop: the bar is in-flow (there is no bottom nav up there).
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.ml-sticky-bar \{ position:static/)
  })
})

describe('Meal logger — food detail is a bottom sheet on phones (audit pain point 8)', () => {
  it('the portion detail, custom food and camera flows all use the sheet classes', () => {
    const sheets = PAGE().match(/className="ml-sheet-overlay"/g) || []
    expect(sheets.length).toBe(3)
    expect(PAGE()).toMatch(/className="ml-sheet"/)
    expect(PAGE()).toMatch(/className="ml-sheet-handle"/)
  })

  it('CSS anchors the sheet to the bottom on phones and centres it on desktop', () => {
    expect(CSS()).toMatch(/\.ml-sheet \{[^}]*border-radius:24px 24px 0 0/)
    expect(CSS()).toMatch(/\.ml-sheet-overlay \{[^}]*align-items:flex-end/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{\s*\.ml-sheet-overlay \{ align-items:center/)
    expect(CSS()).toMatch(/\.ml-sheet \{ border-radius:24px; border-bottom:1px solid var\(--glass-border\)/)
    // Drag handle is a phone affordance only.
    expect(CSS()).toMatch(/\.ml-sheet-handle \{ display:none; \}/)
  })

  it('portion choices and the log button are inside the sheet', () => {
    expect(PAGE()).toMatch(/role="dialog"[^>]*aria-label=\{`\$?\{portionFood\.name\}/)
    expect(PAGE()).toMatch(/Log \$\{portion\}× to \$\{MEAL_LABELS\[activeMeal\]\}/)
  })

  it('sheets are portalled to document.body, above the bottom nav', () => {
    // The page root creates a stacking context, so a sheet rendered
    // inside it can never paint above the fixed bottom nav (z-index 120).
    expect(PAGE()).toMatch(/createPortal\(children, document\.body\)/)
    expect(PAGE().match(/<SheetPortal>/g).length).toBe(3)
    expect(CSS()).toMatch(/\.ml-sheet-overlay \{[^}]*z-index:130/)
  })
})

describe('Meal logger — CSS-first, no desktop-first ternaries', () => {
  it('has no useIsMobile import and no isMobile ternary', () => {
    expect(PAGE()).not.toMatch(/useIsMobile/)
    expect(PAGE()).not.toMatch(/isMobile/)
  })

  it('the meal-groups grid is a CSS class (1 col phones, 2 cols desktop)', () => {
    expect(PAGE()).toMatch(/className="ml-groups"/)
    expect(CSS()).toMatch(/\.ml-groups \{[^}]*grid-template-columns:1fr/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.ml-groups \{ grid-template-columns:1fr 1fr/)
  })

  it('no inline <style> tag in the page (globals.css route)', () => {
    // Line-anchored: the file header comment mentions "<style>" in prose.
    expect(PAGE()).not.toMatch(/^\s*<style>/m)
  })

  it('the header is in-flow with position + z-index (backdrop washout fix)', () => {
    expect(PAGE()).toMatch(/<header className="ml-header">/)
    expect(CSS()).toMatch(/\.ml-header \{ position:relative; z-index:1/)
  })

  it('no literal text-gray-400/300 in Light Mode', () => {
    expect(PAGE()).not.toMatch(/text-gray-400/)
    expect(PAGE()).not.toMatch(/text-gray-300/)
  })
})

describe('Meal logger — logging behaviour preserved (Turn 21 / Turn 24)', () => {
  it('idempotency: one key per submission, in-flight lock, "Logging meal…" state', () => {
    expect(PAGE()).toMatch(/nextIdempotencyKey\(submissionKeyRef\.current, signature\)/)
    expect(PAGE()).toMatch(/logMeal\(mealData, \{ idempotencyKey: keyed\.key \}\)/)
    expect(PAGE()).toMatch(/if \(addInFlightRef\.current\) return false/)
    expect(PAGE()).toMatch(/Logging meal…/)
  })

  it('delete-stays-deleted: by id, 404 means already gone', () => {
    expect(PAGE()).toMatch(/removeMealById\(logged, id\)/)
    expect(PAGE()).toMatch(/isAlreadyDeletedError\(err\)/)
    expect(PAGE()).toMatch(/deleteMeal\(id\)/)
    expect(PAGE()).toMatch(/appendMealOnce\(prev, res\.data\)/)
  })

  it('totals maths and the meals-changed event are intact', () => {
    expect(PAGE()).toMatch(/calories: acc\.calories \+ m\.calories/)
    expect(PAGE()).toMatch(/nutriai:meals-changed/)
    expect(PAGE()).toMatch(/getMeals\(\)/)
  })

  it('voice, scan and custom-food flows are still wired', () => {
    expect(PAGE()).toMatch(/startVoice/)
    expect(PAGE()).toMatch(/ml\.detect\(formData\)/)
    expect(PAGE()).toMatch(/addCustom/)
  })
})
