// Browser-test fix pins (9 Dec 2026 — 16 findings from the real-browser
// test of the trial). Source-level pins (same pattern as the slice tests):
// the assertions read the shipped source. Pure behaviour is unit-tested
// where it was extracted (lib/greeting, lib/chat-format,
// lib/workout-session, lib/meal-sync tipForGoal). Run with:
// npx vitest run lib/browser-fixes.test.js
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const CHAT = () => read('app/chatbot/page.jsx')
const WORKOUT = () => read('app/workout/page.jsx')
const SIDEBAR = () => read('components/shared/AppSidebar.tsx')
const NAVBAR = () => read('components/shared/Navbar.jsx')
const MENU = () => read('components/ui/menu.tsx')
const DASH = () => read('app/dashboard/page.jsx')
const LOGGER = () => read('app/meal-logger/page.jsx')
const CSS = () => read('app/globals.css')
const ACHIEVEMENTS = () => read('app/achievements/page.jsx')
const MEAL_PLAN = () => read('app/meal-plan/page.jsx')
const ONBOARDING = () => read('app/onboarding/page.jsx')
const PROFILE = () => read('app/profile/page.jsx')
const MEAL_SYNC = () => read('lib/meal-sync.js')

describe('1 — coach greeting can never show a blank name', () => {
  it('the welcome name is plain text with a NutriBot fallback, never **bold**', () => {
    expect(CHAT()).toMatch(/const botName = activePersona\?\.name \|\| 'NutriBot'/)
    expect(CHAT()).toMatch(/Hey! I'm \$\{botName\}, your \$\{botTitle\}/)
    expect(CHAT()).not.toMatch(/\*\*\$\{activePersona\.name\}\*\*/)
  })

  it('the formatter is imported from the tested lib, not inlined', () => {
    expect(CHAT()).toMatch(/import \{ formatMessage \} from '\.\.\/\.\.\/lib\/chat-format'/)
  })
})

describe('2 — coach replies render markdown tables as real tables', () => {
  it('formatMessage handles pipe tables (unit-tested in lib/chat-format.test.js)', () => {
    expect(read('lib/chat-format.js')).toMatch(/<table style=/)
    expect(read('lib/chat-format.js')).toMatch(/isTableSeparator/)
  })
})

describe('3 — workout Finish confirm window fits two separate taps', () => {
  it('the arm window is FINISH_ARM_MS (30 s), not a 5 s timeout', () => {
    expect(WORKOUT()).toMatch(/setTimeout\(\(\) => setFinishArmed\(false\), FINISH_ARM_MS\)/)
    expect(WORKOUT()).not.toMatch(/setTimeout\(\(\) => setFinishArmed\(false\), 5000\)/)
    expect(read('lib/workout-session.js')).toMatch(/FINISH_ARM_MS = 30000/)
  })
})

describe('4 — Workout History shows only sets actually logged', () => {
  it('finish sends the exercise via sessionExerciseForSave, never the template', () => {
    expect(WORKOUT()).toMatch(/sessionExercises\.push\(sessionExerciseForSave\(ex, rows\)\)/)
    expect(WORKOUT()).not.toMatch(/sets: ex\.sets \|\| null, reps: parseReps\(ex\.reps\)/)
  })

  it('the reps input placeholder is neutral "reps", not the template reps', () => {
    expect(WORKOUT()).not.toMatch(/placeholder=\{String\(parseReps\(ex\.reps\)/)
  })
})

describe('5 — sidebar XP refreshes after a workout (and meal) save', () => {
  it('the sidebar refetches XP on nutriai:xp-changed and nutriai:meals-changed', () => {
    expect(SIDEBAR()).toMatch(/addEventListener\('nutriai:xp-changed', refreshXp\)/)
    expect(SIDEBAR()).toMatch(/addEventListener\('nutriai:meals-changed', refreshXp\)/)
    expect(SIDEBAR()).toMatch(/removeEventListener\('nutriai:xp-changed', refreshXp\)/)
  })

  it('a saved workout dispatches nutriai:xp-changed', () => {
    expect(WORKOUT()).toMatch(/window\.dispatchEvent\(new Event\('nutriai:xp-changed'\)\)/)
  })
})

describe('6 — no placeholder identity flashes on first load', () => {
  it('the Navbar starts with no name/initials and shows a skeleton', () => {
    expect(NAVBAR()).toMatch(/useState\(null\)/)
    expect(NAVBAR()).not.toMatch(/useState\('User'\)/)
    expect(NAVBAR()).not.toMatch(/useState\('U'\)/)
    expect(NAVBAR()).toMatch(/userName \? <>/)
  })

  it('the sidebar starts with no profile/XP and shows skeletons, never Athlete/Rookie', () => {
    expect(SIDEBAR()).toMatch(/useState<\{ name: string; email: string \} \| null>\(null\)/)
    expect(SIDEBAR()).not.toMatch(/name: 'Athlete'/)
    expect(SIDEBAR()).not.toMatch(/levelName: 'Rookie'/)
    expect(SIDEBAR()).toMatch(/skeleton until the real XP loads/)
    expect(MENU()).toMatch(/user: UserProfile \| null/)
  })
})

describe('7 — greetings use the user local time (Asia/Kolkata)', () => {
  it('Navbar and dashboard share lib/greeting; no getHours() copies remain', () => {
    expect(NAVBAR()).toMatch(/import \{ getGreeting \} from '\.\.\/\.\.\/lib\/greeting'/)
    expect(DASH()).toMatch(/import \{ getGreeting \} from '\.\.\/\.\.\/lib\/greeting'/)
    expect(NAVBAR()).not.toMatch(/new Date\(\)\.getHours\(\)/)
    expect(DASH()).not.toMatch(/new Date\(\)\.getHours\(\)/)
    expect(read('lib/greeting.js')).toMatch(/timeZone: 'Asia\/Kolkata'/)
  })
})

describe('8 — sidebar Dashboard link navigates', () => {
  it('nav items do not slide horizontally on entrance (the click-miss)', () => {
    // The comment still names the old value; the variants themselves must
    // not contain it.
    expect(MENU()).toMatch(/hidden: \{ opacity: 0 \},/)
    expect(MENU()).not.toMatch(/hidden: \{ opacity: 0, x: -20 \}/)
    expect(MENU()).not.toMatch(/visible: \{\n\s+opacity: 1,\n\s+x: 0,/)
  })

  it('a plain left-click also drives the router explicitly', () => {
    expect(MENU()).toMatch(/router\.push\(item\.href\)/)
    expect(MENU()).toMatch(/import \{ useRouter \} from 'next\/navigation'/)
  })
})

describe('9 — Meal Logger shows the real goal', () => {
  it('the goal loads via the dashboard chain (getTodayNutrition + stats fallback), awaited', () => {
    expect(LOGGER()).toMatch(/import api, \{ getMeals, getTodayNutrition,/)
    expect(LOGGER()).toMatch(/const today = await getTodayNutrition\(\)/)
    expect(LOGGER()).toMatch(/stats\?\.calorieGoal/)
    expect(LOGGER()).not.toMatch(/\.catch\(\(\) => \{\}\)/)
  })

  it('"no goal yet" only renders after the load resolves; "…" while loading', () => {
    expect(LOGGER()).toMatch(/goalLoaded \? 'no goal yet' : '…'/)
    expect(LOGGER()).toMatch(/const \[goalLoaded, setGoalLoaded\] = useState\(false\)/)
  })
})

describe('10 — contrast uses theme tokens', () => {
  it('Profile Account + Quick Stats + TDEE values use var(--text-primary)', () => {
    expect(PROFILE()).toMatch(/color:'var\(--text-primary\)', fontWeight:700, fontSize:'0\.82rem' \}\}>\{s\.val\}/)
    expect(PROFILE()).toMatch(/color:'var\(--text-primary\)', fontFamily:"'Clash Display',sans-serif", fontSize:'1\.2rem', fontWeight:900/)
    expect(PROFILE()).toMatch(/color:'var\(--text-primary\)', fontFamily:"'Clash Display',sans-serif", fontSize:'1\.5rem', fontWeight:900/)
    expect(PROFILE()).not.toMatch(/color:s\.color, fontWeight:700, fontSize:'0\.82rem'/)
  })

  it('dark cards lift off the page and the sidebar grey is lighter', () => {
    expect(CSS()).toMatch(/--bg-card: rgba\(62, 56, 49, 0\.62\)/)
    expect(CSS()).not.toMatch(/--bg-card: rgba\(48, 43, 38, 0\.55\)/)
    expect(CSS()).toMatch(/--muted-foreground: 0\.78 0\.02 70/)
  })
})

describe('11 — sticky bars never cover content', () => {
  it('the meal-logger bar has a phone-only spacer after it', () => {
    expect(LOGGER()).toMatch(/className="ml-sticky-spacer"/)
    expect(CSS()).toMatch(/\.ml-sticky-spacer \{ height:48px; \}/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.ml-sticky-spacer \{ height:0; \} \}/)
  })

  it('the workout log bar has desktop clearance for its full height', () => {
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.wo-logbar-spacer \{ height:160px; \} \}/)
  })
})

describe('12 — Achievements search has one magnifier', () => {
  it('the placeholder has no emoji; the positioned icon stays', () => {
    expect(ACHIEVEMENTS()).toMatch(/placeholder="Search achievements\.\.\."/)
    expect(ACHIEVEMENTS()).not.toMatch(/placeholder="🔍/)
  })
})

describe('13 — Meal Plan banner parenthesis', () => {
  it('the banner has no parenthetical that can read as unclosed', () => {
    expect(MEAL_PLAN()).not.toMatch(/\(they don/)
    expect(MEAL_PLAN()).toMatch(/they don&apos;t sync to an account yet\./)
  })
})

describe('14 — onboarding pre-fills the sign-up name', () => {
  it('the name comes from the cached account unless a draft already has one', () => {
    expect(ONBOARDING()).toMatch(/auth\.getCurrentUser\?\.\(\)/)
    expect(ONBOARDING()).toMatch(/!isDemoUser\(cached\)/)
    expect(ONBOARDING()).toMatch(/name: prev\.name \|\| cached\.name/)
  })
})

describe('15 — numbers use locale formatting', () => {
  it('tipForGoal formats the gap (unit-tested in lib/meal-sync.test.js)', () => {
    expect(MEAL_SYNC()).toMatch(/diff\.toLocaleString\('en-GB'\)/)
    expect(MEAL_SYNC()).toMatch(/Math\.abs\(diff\)\.toLocaleString\('en-GB'\)/)
  })

  it('the meal-logger goal line is formatted', () => {
    expect(LOGGER()).toMatch(/goalCalories\.toLocaleString\('en-GB'\)\} kcal/)
  })
})

describe('16 — one consistent (demo) name everywhere', () => {
  it('onboarding syncs the cached identity after saving the profile', () => {
    expect(ONBOARDING()).toMatch(/localStorage\.setItem\('nutriai_user', JSON\.stringify\(\{ \.\.\.cached, name: profileRes\.data\?\.name \|\| formData\.name\.trim\(\)/)
  })
})
