// Trial slice 6 — workout mobile-first pins. Run with: npx vitest run lib/workout-slice6.test.js
// Source-level pins (same pattern as lib/coach-slice5.test.js): the slice is
// a layout change, so the assertions read the shipped source. Behaviour
// (per-set logging, last-session prefill, History edit/delete, MET maths)
// is pinned by presence of the exact mechanisms, not re-tested here.
//
// Scope note: the mockup 07 week strip / active-exercise card / sticky Log
// bar / History map onto the page's existing structure: the week strip is
// the Weekly Plan tab's currentWeek strip, the active card is the live
// workout banner's exercise card, the Log bar logs the first undone
// exercise (same doneExercise handler as the per-card ✓ Done button),
// and History stays a tab — the tabs are preserved, not flattened into
// one scroll, so no logging behaviour changes.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const WORKOUT = () => read('app/workout/page.jsx')
const CSS = () => read('app/globals.css')

describe('Workout — week strip is horizontal-scroll, not a cramped 7-col grid', () => {
  it('the Weekly tab uses the wo-week-strip class, not repeat(7,1fr)', () => {
    expect(WORKOUT()).toMatch(/className="wo-week-strip"/)
    expect(WORKOUT()).not.toMatch(/repeat\(7,1fr\)/)
    expect(WORKOUT()).toMatch(/className="wo-week-day"/)
    expect(CSS()).toMatch(/\.wo-week-strip \{[^}]*display:flex;[^}]*overflow-x:auto/)
    expect(CSS()).toMatch(/\.wo-week-day \{ flex:0 0 148px; \}/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-week-strip \{ display:grid; grid-template-columns:repeat\(7,1fr\)/)
  })

  it('the 12-week heatmap is a scroll strip on phones, not repeat(12,1fr)', () => {
    expect(WORKOUT()).toMatch(/className="wo-heatmap"/)
    expect(WORKOUT()).not.toMatch(/repeat\(12,1fr\)/)
    expect(WORKOUT()).toMatch(/className="wo-heatmap-week"/)
    expect(CSS()).toMatch(/\.wo-heatmap \{[^}]*display:flex;[^}]*overflow-x:auto/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-heatmap \{ display:grid; grid-template-columns:repeat\(12,1fr\)/)
  })
})

describe('Workout — one active-exercise card with big per-set rows and steppers', () => {
  it('the exercise grid is one column on phones, two on desktop', () => {
    expect(WORKOUT()).toMatch(/className="wo-ex-grid"/)
    expect(CSS()).toMatch(/\.wo-ex-grid \{[^}]*grid-template-columns:1fr/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-ex-grid \{ grid-template-columns:repeat\(2,1fr\)/)
  })

  it('exercise cards stack on phones (Done button full-width below the rows)', () => {
    expect(WORKOUT()).toMatch(/className="wo-ex-card"/)
    expect(WORKOUT()).toMatch(/className="wo-ex-done"/)
    expect(CSS()).toMatch(/\.wo-ex-card \{[^}]*flex-direction:column;[^}]*align-items:stretch/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-ex-card \{ flex-direction:row;[^}]*align-items:center/)
    expect(CSS()).toMatch(/\.wo-ex-done \{ min-height:48px; width:100%; \}/)
  })

  it('per-set rows have −/+ weight steppers (2.5 kg) with 48px targets', () => {
    expect(WORKOUT()).toMatch(/className="wo-stepper"/)
    expect(WORKOUT()).toMatch(/aria-label=\{`Decrease weight for \$\{ex\.name\} set \$\{si \+ 1\}`\}/)
    expect(WORKOUT()).toMatch(/aria-label=\{`Increase weight for \$\{ex\.name\} set \$\{si \+ 1\}`\}/)
    expect(WORKOUT()).toMatch(/stepWeight\(r\.weight, -2\.5\)/)
    expect(WORKOUT()).toMatch(/stepWeight\(r\.weight, 2\.5\)/)
    expect(WORKOUT()).toMatch(/function stepWeight\(current, delta\)/)
    expect(CSS()).toMatch(/\.wo-stepper-btn \{ width:48px; height:48px; min-width:48px;/)
    expect(CSS()).toMatch(/\.wo-set-row \{ display:flex;[^}]*flex-wrap:wrap/)
  })

  it('set inputs are 48px tall and the Add-set button is a 48px target', () => {
    expect(WORKOUT()).toMatch(/minHeight:'48px'/)
    expect(WORKOUT()).toMatch(/className="wo-add-set"/)
    expect(CSS()).toMatch(/\.wo-add-set \{[^}]*min-height:48px/)
  })
})

describe('Workout — sticky Log set bar (mockup 07)', () => {
  it('a fixed bar above the bottom nav logs the first undone exercise', () => {
    expect(WORKOUT()).toMatch(/className=\{`wo-logbar\$\{logbarCollapsed \? ' wo-logbar-collapsed' : ''\}`\}/)
    expect(WORKOUT()).toMatch(/className="wo-logbar-btn"/)
    expect(WORKOUT()).toMatch(/className="wo-logbar-spacer"/)
    expect(WORKOUT()).toMatch(/const firstUndone = activeWorkout\.exercises\.findIndex/)
    expect(WORKOUT()).toMatch(/doneExercise\(firstUndone, currentEx\.rest\)/)
    expect(WORKOUT()).toMatch(/`✓ Log \$\{currentEx\.name\}`/)
    expect(CSS()).toMatch(/\.wo-logbar \{ position:fixed;[^}]*bottom:calc\(104px \+ env\(safe-area-inset-bottom\)\)/)
    expect(CSS()).toMatch(/\.wo-logbar-btn \{[^}]*min-height:56px;[^}]*background:var\(--brand-gradient\)/)
  })

  it('when every exercise is done the bar becomes the Finish action', () => {
    expect(WORKOUT()).toMatch(/const allDone = firstUndone === -1/)
    expect(WORKOUT()).toMatch(/onClick=\{allDone \? finishWorkout/)
    expect(WORKOUT()).toMatch(/'✓ Finish workout'/)
  })

  it('the banner stats row wraps — it measured ~459px and pushed the layout viewport to 492px, which put the fixed bar off-screen', () => {
    expect(WORKOUT()).toMatch(/className="wo-banner-stats"/)
    expect(CSS()).toMatch(/\.wo-banner-stats \{[^}]*flex-wrap:wrap/)
  })
})

describe('Workout — faint-text fixes (audit pain point 3)', () => {
  it('no literal dark-grey text colours survive (#4B5563 / #374151)', () => {
    expect(WORKOUT()).not.toMatch(/#4B5563/)
    expect(WORKOUT()).not.toMatch(/#374151/)
  })

  it('the dark surfaces are theme-aware — glass in Light, dark in Dark (titles were dark-on-dark)', () => {
    expect(WORKOUT()).toMatch(/className="wo-banner"/)
    expect(WORKOUT()).toMatch(/className="wo-modal-dark"/)
    expect(WORKOUT()).toMatch(/className="wo-pr-banner"/)
    // No hardcoded near-black background survives on these surfaces: the
    // banner keeps the glass background from ...card, the modals/PR banner
    // get it from CSS, and Dark Mode keeps its dark look via the same rule.
    expect(WORKOUT()).not.toMatch(/background:`linear-gradient\(135deg, rgba\(12,12,20,0\.98\)/)
    expect(WORKOUT()).not.toMatch(/background:'rgba\(10,10,18,0\.99\)'/)
    expect(WORKOUT()).not.toMatch(/background:'linear-gradient\(135deg, rgba\(20,16,10,0\.98\)/)
    expect(CSS()).toMatch(/\.wo-banner \{ background:var\(--glass-bg\); \}/)
    expect(CSS()).toMatch(/\.wo-modal-dark \{ background:var\(--glass-bg\); \}/)
    expect(CSS()).toMatch(/html\[data-theme="dark"\] \.wo-modal-dark \{ background:rgba\(10,10,18,0\.99\); \}/)
    expect(CSS()).toMatch(/\.wo-pr-banner \{ background:var\(--glass-bg\); \}/)
  })

  it('no literal text-gray-400/300 in Light Mode', () => {
    expect(WORKOUT()).not.toMatch(/text-gray-400/)
    expect(WORKOUT()).not.toMatch(/text-gray-300/)
  })
})

describe('Workout — CSS-first, no desktop-first ternaries', () => {
  it('has no useIsMobile import and no isMobile ternary', () => {
    expect(WORKOUT()).not.toMatch(/useIsMobile/)
    expect(WORKOUT()).not.toMatch(/isMobile/)
  })

  it('the 2/4 stat grids, progress grid and modal stats grid are CSS classes', () => {
    expect(WORKOUT()).toMatch(/className="wo-grid-2-4"/)
    expect(WORKOUT()).toMatch(/className="wo-progress-grid"/)
    expect(WORKOUT()).toMatch(/className="wo-modal-stats"/)
    expect(CSS()).toMatch(/\.wo-grid-2-4 \{[^}]*grid-template-columns:repeat\(2,1fr\)/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-grid-2-4 \{ grid-template-columns:repeat\(4,1fr\)/)
    expect(CSS()).toMatch(/\.wo-progress-grid \{[^}]*grid-template-columns:1fr/)
    expect(CSS()).toMatch(/\.wo-modal-stats \{[^}]*grid-template-columns:repeat\(2,1fr\)/)
    expect(CSS()).toMatch(/@media \(min-width:768px\) \{ \.wo-modal-stats \{ grid-template-columns:repeat\(5,1fr\)/)
  })

  it('tabs and utility buttons are 48px targets via CSS', () => {
    expect(WORKOUT()).toMatch(/className="wo-tab"/)
    expect(WORKOUT()).toMatch(/className="wo-util-btn"/)
    expect(CSS()).toMatch(/\.wo-tab \{ min-height:48px; \}/)
    expect(CSS()).toMatch(/\.wo-util-btn \{ min-height:48px; \}/)
  })

  it('the header is in-flow with position + z-index (backdrop washout fix)', () => {
    expect(WORKOUT()).toMatch(/className="wo-header"/)
    expect(CSS()).toMatch(/\.wo-header \{ position:relative; z-index:1; \}/)
  })

  it('no inline <style> tag in the page (globals.css route)', () => {
    expect(WORKOUT()).not.toMatch(/^\s*<style>/m)
  })
})

describe('Workout — behaviour preserved', () => {
  it('per-set logging, last-session prefill and the MET calorie maths are intact', () => {
    expect(WORKOUT()).toMatch(/workoutsApi\.log\(\{/)
    expect(WORKOUT()).toMatch(/const \[exSets, setExSets\] = useState\(\{\}\)/)
    expect(WORKOUT()).toMatch(/lastSetsFor\(ex\.name\)/)
    expect(WORKOUT()).toMatch(/workoutCalories\(\{ category: activeWorkout\.category/)
    expect(WORKOUT()).toMatch(/import \{ workoutCalories, nextWeightKg \} from '\.\.\/\.\.\/lib\/workout-energy'/)
  })

  it('History with per-set detail, edit and delete are still wired', () => {
    expect(WORKOUT()).toMatch(/workoutsApi\.update\(editingId/)
    expect(WORKOUT()).toMatch(/workoutsApi\.remove\(id\)/)
    expect(WORKOUT()).toMatch(/formatSets\(ex\)/)
    expect(WORKOUT()).toMatch(/setActiveTab\(tab\.id\)/)
  })

  it('the two-tap Finish (armed confirm) and PR detection are still wired', () => {
    expect(WORKOUT()).toMatch(/finishArmed/)
    expect(WORKOUT()).toMatch(/workoutsApi\.savePR\(/)
    expect(WORKOUT()).toMatch(/epley1RM\(r\.weight/)
  })
})
