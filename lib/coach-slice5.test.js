// Trial slice 5 — coach mobile-first pins. Run with: npx vitest run lib/coach-slice5.test.js
// Source-level pins (same pattern as lib/meal-logger-slice4.test.js): the slice is
// a layout change, so the assertions read the shipped source. Behaviour
// (Groq chat via the backend proxy, message history, quick actions) is pinned by
// presence of the exact mechanisms, not re-tested here.
//
// Scope note: the "Coach" of mockup 06 is the AI chat, which lives at
// /chatbot (Groq, 4 personas, quick actions); /coach is the Adaptive Coach
// analytics dashboard (readiness / TDEE / targets / sleep / forecast). Both
// were rebuilt mobile-first in this slice; ChatWindow.jsx is an unused orphan
// (local echo only, no Groq, imported nowhere) and was deliberately left alone.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const FRONTEND = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (rel) => readFileSync(path.join(FRONTEND, rel), 'utf8')

const CHAT = () => read('app/chatbot/page.jsx')
const CHAT_FORMAT = () => read('lib/chat-format.js')
const COACH = () => read('app/coach/page.jsx')
const CSS = () => read('app/globals.css')

describe('Coach chat — full-height thread per mockup 06', () => {
  it('the chat root is a full-height flex column sized to the viewport', () => {
    expect(CHAT()).toMatch(/className="cb-root"/)
    expect(CSS()).toMatch(/\.cb-root \{[^}]*display:flex; flex-direction:column; height:calc\(100dvh - 192px\)/)
    expect(CSS()).toMatch(/\.cb-thread \{[^}]*flex:1; overflow-y:auto/)
  })

  it('assistant bubbles are glass, user bubbles are the brand gradient', () => {
    expect(CHAT()).toMatch(/cb-bubble--bot/)
    expect(CHAT()).toMatch(/cb-bubble--user/)
    expect(CSS()).toMatch(/\.cb-bubble--bot \{[^}]*background:var\(--bg-card\)/)
    expect(CSS()).toMatch(/\.cb-bubble--user \{[^}]*background:var\(--brand-gradient\)[^}]*color:#fff/)
  })

  it('has a header card with the coach name and "Groq AI Live" status', () => {
    expect(CHAT()).toMatch(/className="glass cb-header"/)
    expect(CHAT()).toMatch(/Groq AI Live/)
    expect(CHAT()).toMatch(/className="cb-live-dot"/)
    expect(CHAT()).toMatch(/className="cb-header-name"/)
  })

  it('has a sticky composer with a gradient circular send button', () => {
    expect(CHAT()).toMatch(/className="cb-composer"/)
    expect(CHAT()).toMatch(/className="cb-send"/)
    expect(CHAT()).toMatch(/aria-label="Send message"/)
    expect(CSS()).toMatch(/\.cb-composer \{[^}]*flex-shrink:0/)
    expect(CSS()).toMatch(/\.cb-send \{[^}]*width:52px; height:52px; border-radius:50%;[^}]*background:var\(--brand-gradient\)/)
  })

  it('starters are one horizontal-scroll row on phones (thread is not crushed)', () => {
    expect(CHAT()).toMatch(/className="cb-starters"/)
    expect(CSS()).toMatch(/\.cb-starters \{[^}]*flex-wrap:nowrap;[^}]*overflow-x:auto/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.cb-starters \{ flex-wrap:wrap/)
  })

  it('quick actions are a horizontal scroll chip row above the composer', () => {
    expect(CHAT()).toMatch(/className="cb-chips"/)
    expect(CHAT()).toMatch(/QUICK_ACTIONS\.map\(\(action, i\) =>/)
    expect(CSS()).toMatch(/\.cb-chips \{[^}]*display:flex;[^}]*overflow-x:auto/)
    // Desktop hides the row: the sidebar Quick Actions serve it there.
    expect(CSS()).toMatch(/@media \(min-width:1024px\) \{ \.cb-chips \{ display:none; \} \}/)
  })
})

describe('Coach chat — faint-text fixes (audit pain point 3)', () => {
  it('inactive coach names use the theme token, not literal white', () => {
    expect(CHAT()).toMatch(/color: activePersona\.id===persona\.id \? persona\.color : 'var\(--text-primary\)'/)
    expect(CHAT()).not.toMatch(/: 'white'/)
  })

  it('no literal dark-grey text colours survive (#4B5563 / #374151)', () => {
    expect(CHAT()).not.toMatch(/#4B5563/)
    expect(CHAT()).not.toMatch(/#374151/)
    expect(CHAT()).toMatch(/className="cb-persona-desc"/)
    expect(CSS()).toMatch(/\.cb-persona-desc \{[^}]*color:var\(--text-muted\)/)
    expect(CSS()).toMatch(/\.cb-starters-label \{[^}]*color:var\(--text-muted\)/)
  })

  it('assistant bold text and headings use the theme token, not white', () => {
    // The formatter moved to lib/chat-format.js (table support + unit
    // tests); the page imports it. The token rule is pinned where the
    // markup is now generated.
    expect(CHAT()).toMatch(/import \{ formatMessage \} from '\.\.\/\.\.\/lib\/chat-format'/)
    expect(CHAT_FORMAT()).toMatch(/<strong style="color:var\(--text-primary\);font-weight:700">/)
    expect(CHAT_FORMAT()).not.toMatch(/color:white/)
    expect(CHAT_FORMAT()).not.toMatch(/color: 'white'/)
    expect(CHAT()).not.toMatch(/color:white/)
    expect(CHAT()).not.toMatch(/color: 'white'/)
  })

  it('no literal text-gray-400/300 in Light Mode', () => {
    expect(CHAT()).not.toMatch(/text-gray-400/)
    expect(CHAT()).not.toMatch(/text-gray-300/)
  })
})

describe('Coach chat — CSS-first, no desktop-first ternaries', () => {
  it('has no useIsMobile import and no isMobile ternary', () => {
    expect(CHAT()).not.toMatch(/useIsMobile/)
    expect(CHAT()).not.toMatch(/isMobile/)
  })

  it('the persona selector is one markup morphed by CSS (strip ↔ grid)', () => {
    expect(CHAT()).toMatch(/className="cb-personas"/)
    expect(CHAT()).toMatch(/className="glass cb-persona"/)
    expect(CSS()).toMatch(/\.cb-personas \{[^}]*display:flex;[^}]*overflow-x:auto/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{\s*\.cb-personas \{ display:grid; grid-template-columns:repeat\(4,1fr\)/)
  })

  it('the sidebar is desktop-only via CSS, not a JS ternary', () => {
    expect(CHAT()).toMatch(/className="cb-side"/)
    expect(CSS()).toMatch(/\.cb-side \{ display:none; \}/)
    expect(CSS()).toMatch(/@media \(min-width:1024px\) \{ \.cb-side \{ display:flex/)
  })

  it('no inline <style> tag in the page (globals.css route)', () => {
    expect(CHAT()).not.toMatch(/^\s*<style>/m)
  })

  it('the header is in-flow with position + z-index (backdrop washout fix)', () => {
    expect(CHAT()).toMatch(/<header className="glass cb-header">/)
    expect(CSS()).toMatch(/\.cb-header \{ position:relative; z-index:1/)
  })
})

describe('Coach chat — behaviour preserved (Groq, history, quick actions)', () => {
  it('AI calls still go through the backend proxy with persona + user context', () => {
    expect(CHAT()).toMatch(/ml\.chat\(\{/)
    expect(CHAT()).toMatch(/message: text,/)
    expect(CHAT()).toMatch(/persona: activePersona\.id,/)
    expect(CHAT()).toMatch(/systemPrompt: activePersona\.systemPrompt/)
    expect(CHAT()).toMatch(/user_data: \{/)
  })

  it('message history still persists per user + persona in localStorage', () => {
    expect(CHAT()).toMatch(/nutriai_chat_\$\{userId\}_\$\{personaId\}/)
    expect(CHAT()).toMatch(/localStorage\.setItem\(chatKey\(activePersona\.id\)/)
    expect(CHAT()).toMatch(/localStorage\.getItem\(chatKey\(activePersona\.id\)\)/)
  })

  it('all four personas and all eight quick actions are still defined', () => {
    expect(CHAT()).toMatch(/id:'nutrition', name:'NutriBot'/)
    expect(CHAT()).toMatch(/id:'workout', name:'FitCoach'/)
    expect(CHAT()).toMatch(/id:'health', name:'WellnessAI'/)
    expect(CHAT()).toMatch(/id:'transformation', name:'TransformAI'/)
    expect(CHAT()).toMatch(/label:'Analyze My Diet'/)
    expect(CHAT()).toMatch(/label:'Protein Sources'/)
  })

  it('retry, clear-chat and the skippable streaming are still wired', () => {
    expect(CHAT()).toMatch(/failedText: text/)
    expect(CHAT()).toMatch(/localStorage\.removeItem\(chatKey\(activePersona\.id\)\)/)
    expect(CHAT()).toMatch(/skipStreamRef\.current = true/)
    expect(CHAT()).toMatch(/Show full reply/)
  })
})

describe('Adaptive Coach (/coach) — mobile-first analytics', () => {
  it('the page is one column on phones, auto-fit grid on desktop', () => {
    expect(COACH()).toMatch(/className="coach-root"/)
    expect(COACH()).toMatch(/className="coach-grid"/)
    expect(CSS()).toMatch(/\.coach-grid \{[^}]*grid-template-columns:1fr/)
    expect(CSS()).toMatch(/@media \(min-width:769px\) \{ \.coach-grid \{ grid-template-columns:repeat\(auto-fit,minmax\(min\(320px,100%\),1fr\)\)/)
  })

  it('cards use the shared glass class, full-width cards span via CSS', () => {
    expect(COACH()).toMatch(/className=\{`glass coach-card/)
    expect(COACH()).toMatch(/className="coach-span"/)
    expect(CSS()).toMatch(/\.coach-span \{ grid-column:1 \/ -1; \}/)
  })

  it('soreness buttons and sleep stars are 48px touch targets', () => {
    expect(COACH()).toMatch(/className="coach-sore-btn"/)
    expect(COACH()).toMatch(/className="coach-star-btn"/)
    expect(CSS()).toMatch(/\.coach-sore-btn \{ width:48px; height:48px/)
    expect(CSS()).toMatch(/\.coach-star-btn \{ min-width:48px; min-height:48px/)
  })

  it('the header is in-flow with position + z-index (backdrop washout fix)', () => {
    expect(COACH()).toMatch(/className="coach-header"/)
    expect(CSS()).toMatch(/\.coach-header \{ position:relative; z-index:1/)
  })

  it('no literal text-gray-400/300 in Light Mode', () => {
    expect(COACH()).not.toMatch(/text-gray-400/)
    expect(COACH()).not.toMatch(/text-gray-300/)
  })

  it('no inline <style> tag in the page (globals.css route)', () => {
    expect(COACH()).not.toMatch(/^\s*<style>/m)
  })
})

describe('Adaptive Coach (/coach) — behaviour preserved', () => {
  it('core coaching endpoints are still fetched with per-section failure', () => {
    expect(COACH()).toMatch(/api\.get\('\/api\/coaching\/tdee'\)/)
    expect(COACH()).toMatch(/api\.get\('\/api\/coaching\/targets'\)/)
    expect(COACH()).toMatch(/api\.get\('\/api\/sleep\?days=14'\)/)
    expect(COACH()).toMatch(/api\.get\('\/api\/coaching\/weight-forecast'\)/)
    expect(COACH()).toMatch(/Promise\.allSettled/)
    expect(COACH()).toMatch(/api\.get\(s == null \? '\/api\/coaching\/readiness'/)
  })

  it('sleep logging and the 7-day forecast are still wired', () => {
    expect(COACH()).toMatch(/api\.post\('\/api\/sleep'/)
    expect(COACH()).toMatch(/ml\.forecast\(\{ historical_data: weekly \}\)/)
    expect(COACH()).toMatch(/LogWeight compact/)
  })
})
