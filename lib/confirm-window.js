// Two-tap confirm arm window, shared by every destructive two-tap
// confirmation in the app (Delete account, Reset demo, Reset all data,
// Delete workout, Delete post). Was 5 s everywhere — too short for two
// separate taps in a slow/cloud browser (screenshot + decide per tap
// easily exceeds 5 s), so the button just re-armed and the action never
// fired unless double-clicked (re-test 9 Dec, same class as the workout
// Finish button). 30 s still confirms intent but fits real tap pacing —
// the same value as the workout Finish window (FINISH_ARM_MS in
// lib/workout-session.js).
//
// Deliberately NOT used by the weight-entry delete or the meal-plan
// "Start This Plan" confirm: those have no disarm timeout at all — they
// stay armed until Cancel/Keep or another action, so they never expire.
export const CONFIRM_ARM_MS = 30000
