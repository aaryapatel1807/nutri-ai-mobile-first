// Workout-session tests — the finish rules. Run with:
// npx vitest run lib/workout-session.test.js
import { describe, it, expect } from 'vitest'
import { FINISH_ARM_MS, sessionExerciseForSave } from './workout-session.js'

describe('FINISH_ARM_MS — two-tap confirm window', () => {
  it('is long enough for two separate taps (30 s, not 5 s)', () => {
    expect(FINISH_ARM_MS).toBe(30000)
    expect(FINISH_ARM_MS).toBeGreaterThan(5000)
  })
})

describe('sessionExerciseForSave — History shows only sets actually logged', () => {
  const ex = { name: 'Barbell Bench Press', sets: 4, reps: '7' }

  it('logged set rows are sent as per-set rows (blank weight = bodyweight)', () => {
    const rows = [{ weight: null, reps: 7 }]
    expect(sessionExerciseForSave(ex, rows)).toEqual({ name: 'Barbell Bench Press', sets: rows })
  })

  it('no logged rows sends the name only — never the template prescription', () => {
    const saved = sessionExerciseForSave(ex, [])
    expect(saved).toEqual({ name: 'Barbell Bench Press' })
    expect(saved).not.toHaveProperty('sets')
    expect(saved).not.toHaveProperty('reps')
  })

  it('a null/undefined row list also sends the name only', () => {
    expect(sessionExerciseForSave(ex, null)).toEqual({ name: 'Barbell Bench Press' })
    expect(sessionExerciseForSave(ex, undefined)).toEqual({ name: 'Barbell Bench Press' })
  })
})
