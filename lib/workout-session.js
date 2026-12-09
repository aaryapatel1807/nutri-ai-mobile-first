// Workout-save helpers — extracted from app/workout/page.jsx so the
// finish rules are unit-tested in lib/workout-session.test.js.

// How long the two-tap Finish confirmation stays armed. Was 5 s — too
// short for two separate taps in a slow/cloud browser (screenshot +
// decide per tap easily exceeds 5 s), so Finish only worked on a
// double-click. 30 s still confirms intent but fits real tap pacing.
export const FINISH_ARM_MS = 30000

// One exercise as sent to POST /api/workouts: only the sets actually
// logged. An exercise with no logged set rows is still recorded (so the
// session is complete) but with NO invented prescription — the old code
// sent the template { sets, reps }, so History showed "4×7" for a single
// set the user never entered values for. { name } alone renders as "—"
// via formatSets, and the backend accepts it (the same shape the History
// edit path already sends for an exercise with no rows).
export function sessionExerciseForSave(ex, rows) {
  if (Array.isArray(rows) && rows.length) return { name: ex.name, sets: rows }
  return { name: ex.name }
}
