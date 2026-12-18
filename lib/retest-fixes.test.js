// Re-test fix pins (9 Dec 2026 — second real-browser test of the trial,
// 12:50–13:01 IST, desktop viewport). Source-level pins (same pattern as
// lib/browser-fixes.test.js): the assertions read the shipped source.
// Run with: npx vitest run lib/retest-fixes.test.js
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { CONFIRM_ARM_MS } from './confirm-window'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const WORKOUT = () => read('app/workout/page.jsx')
const PROFILE = () => read('app/profile/page.jsx')
const COMMUNITY = () => read('app/community/page.jsx')
const ONBOARDING = () => read('app/onboarding/page.jsx')

describe('1 — workout Log bar cannot cover the workout list any more', () => {
  it('there are TWO logbar spacers: banner-internal and page-end', () => {
    const hits = WORKOUT().match(/className="wo-logbar-spacer"/g) || []
    expect(hits.length).toBe(2)
  })

  it('the page-end spacer is the last in-flow element, after the tab content, only while a workout is live', () => {
    const first = WORKOUT().indexOf('className="wo-logbar-spacer"')
    const second = WORKOUT().indexOf('className="wo-logbar-spacer"', first + 1)
    expect(second).toBeGreaterThan(first)
    // The tab content lives in the mode="wait" AnimatePresence; the second
    // spacer sits after it, so the list/history can scroll past the bar.
    expect(second).toBeGreaterThan(WORKOUT().indexOf('mode="wait"'))
    // ...and it is rendered only while the fixed bar exists.
    expect(WORKOUT().slice(second - 60, second)).toMatch(/activeWorkout && \(/)
  })

  it('the bar is still fixed above the bottom nav (collapsible since 18 Dec 2026)', () => {
    expect(read('app/globals.css')).toMatch(
      /\.wo-logbar \{ position:fixed; left:calc\(var\(--sidebar-w, 0px\) \+ 16px\); right:16px; max-width:760px; margin-inline:auto; bottom:calc\(104px \+ env\(safe-area-inset-bottom\)\); z-index:60;/
    )
    expect(read('app/globals.css')).toMatch(/\.wo-logbar-collapsed \{ left:auto; right:16px; \}/)
  })
})

describe('2 — every two-tap confirm stays armed 30 s, not 5 s', () => {
  it('the shared window is 30 s', () => {
    expect(CONFIRM_ARM_MS).toBe(30000)
  })

  it('Delete account, Reset demo and Reset all data use it', () => {
    expect(PROFILE()).toMatch(/import \{ CONFIRM_ARM_MS \} from '\.\.\/\.\.\/lib\/confirm-window'/)
    expect(PROFILE()).toMatch(/setTimeout\(\(\) => setResetDemoArmed\(false\), CONFIRM_ARM_MS\)/)
    expect(PROFILE()).toMatch(/setTimeout\(\(\) => setResetDataArmed\(false\), CONFIRM_ARM_MS\)/)
    expect(PROFILE()).toMatch(/setTimeout\(\(\) => setDeleteArmed\(false\), CONFIRM_ARM_MS\)/)
  })

  it('Delete workout (History) uses it', () => {
    expect(WORKOUT()).toMatch(/import \{ CONFIRM_ARM_MS \} from '\.\.\/\.\.\/lib\/confirm-window'/)
    expect(WORKOUT()).toMatch(/setTimeout\(\(\) => setConfirmDeleteId\(null\), CONFIRM_ARM_MS\)/)
  })

  it('Delete post (community) uses it', () => {
    expect(COMMUNITY()).toMatch(/import \{ CONFIRM_ARM_MS \} from '\.\.\/\.\.\/lib\/confirm-window'/)
    expect(COMMUNITY()).toMatch(/setTimeout\(\(\) => setDeleteArmedId\(\(cur\) => \(cur === id \? null : cur\)\), CONFIRM_ARM_MS\)/)
  })

  it('no 5 s disarm timeout remains in any of the three pages', () => {
    for (const src of [PROFILE(), WORKOUT(), COMMUNITY()]) {
      expect(src).not.toMatch(/setTimeout\([^)]*, 5000\)/)
    }
  })

  it('the confirms without a timeout were left alone (they never expire)', () => {
    // Weight-entry delete and meal-plan "Start This Plan" arm with no
    // setTimeout disarm — they stay armed until Cancel/Keep/another action.
    expect(PROFILE()).toMatch(/onClick=\{\(\) => \{ setConfirmDeleteId\(d\.id\);/)
    expect(read('app/meal-plan/page.jsx')).toMatch(/confirmPlanId !== plan\.id/)
    expect(read('app/meal-plan/page.jsx')).not.toMatch(/setConfirmPlanId\(null\), 5000|CONFIRM_ARM_MS/)
  })
})

describe('3 — onboarding "blank white card" is a mid-flight animation capture, not a stuck state', () => {
  it('every step fades/slides in over 0.3 s — so the card is blank only mid-transition', () => {
    const steps = ONBOARDING().match(/initial=\{\{ x: 50, opacity: 0 \}\}/g) || []
    expect(steps.length).toBe(6)
    const durations = ONBOARDING().match(/transition=\{\{ duration: 0\.3 \}\}/g) || []
    expect(durations.length).toBe(6)
  })

  it('steps serialize exit-then-enter, so each Continue tap has a ~0.6 s blank window', () => {
    expect(ONBOARDING()).toMatch(/<AnimatePresence mode="wait">/)
    expect(ONBOARDING()).toMatch(/exit=\{\{ x: -50, opacity: 0 \}\}/)
  })

  it('nothing gates the steps on a load that could leave them at opacity 0', () => {
    // The outer wrapper's variants carry no opacity gate (initial is {}),
    // and no step is rendered behind a loading flag.
    expect(read('lib/animations.js')).toMatch(/staggerContainer = \{\n  initial: \{\},/)
  })
})
