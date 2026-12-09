'use client'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import api, { getMeals, getTodayNutrition, logMeal, deleteMeal, getCurrentUser, ml, localDayQuery } from '../../lib/api'
import { nextIdempotencyKey, appendMealOnce, removeMealById, reinsertMeal, isAlreadyDeletedError } from '../../lib/meal-sync'
import {
  searchFoods, scaleFood,
  getRecentFoods, addRecentFood,
  getFavoriteFoods, toggleFavorite, isFavorite,
} from '../../lib/foods-db'
import ScenicBackdrop from '@/components/shared/ScenicBackdrop'

// Trial slice 4 — meal logger mobile-first (mockup 05, PLAN §4 row 05).
// Search-first layout, meal-type chips, big tappable food rows with +
// buttons, "Today so far" progress card, sticky gradient log bar.
// Food detail opens as a BOTTOM SHEET on ≤768px (audit pain point 8) and
// a centred modal on desktop — the switch is pure CSS (.ml-sheet in
// app/globals.css). Layout CSS lives in globals.css (not a <style> tag)
// so it never mismatches between server and client render. All logging
// behaviour is unchanged: Turn 21 idempotency, Turn 24 CORS, the
// "Logging meal…" disabled state, delete-stays-deleted, totals maths.

// Mockup chip order (Breakfast, Lunch, Snacks, Dinner); the stored
// mealType value stays 'Snack' — only the display label is 'Snacks'.
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snack', 'Dinner']
const MEAL_LABELS = { Breakfast: 'Breakfast', Lunch: 'Lunch', Snack: 'Snacks', Dinner: 'Dinner' }
const MEAL_EMOJI = { Breakfast: '🌅', Lunch: '☀️', Snack: '🍎', Dinner: '🌙' }

const PORTIONS = [
  { label: '½×', factor: 0.5 },
  { label: '1×', factor: 1 },
  { label: '1½×', factor: 1.5 },
  { label: '2×', factor: 2 },
]

// Portals a sheet to document.body (same pattern as components/ui/Modal):
// the page root creates a stacking context, so a sheet rendered inside it
// can never paint above the fixed bottom nav (z-index 120) — the nav
// would cover the sheet's Log button. Portalled, the overlay's z-index
// 130 wins globally. Mount-gated so the server render never touches
// `document`.
function SheetPortal({ children }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted || typeof document === 'undefined') return null
  return createPortal(children, document.body)
}

export default function MealLogger() {
  const [activeMeal, setActiveMeal] = useState('Breakfast')
  const [search, setSearch] = useState('')
  const [logged, setLogged] = useState([])
  // Calorie goal from the user's saved profile — null until onboarding
  // sets it (Turn 14: no flat-2000 fallback anywhere; the UI shows "—").
  const [goalCalories, setGoalCalories] = useState(null)
  // Whether the goal load has resolved: "no goal yet" must only render
  // AFTER the load finishes with no goal — the old code rendered it
  // immediately while the goal was still null-but-loading, so a user with
  // a 2,010 kcal goal saw "Today so far 0/no goal yet".
  const [goalLoaded, setGoalLoaded] = useState(false)
  // Slice 4 — the search bar lives on the page (not in a modal); the
  // results card opens under the chips while the user is browsing food.
  const [browseOpen, setBrowseOpen] = useState(false)
  const searchInputRef = useRef(null)
  const [showCamera, setShowCamera] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [scanError, setScanError] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const [custom, setCustom] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  // Food search state: portion sheet, recents, favorites
  const [portionFood, setPortionFood] = useState(null)
  const [portion, setPortion] = useState(1)
  const [recents, setRecents] = useState([])
  const [favs, setFavs] = useState([])
  const [favOnly, setFavOnly] = useState(false)
  // Turn 21 — submission/deletion locks (duplicate-logging + auto-rollback
  // bugs). `logging` disables the Log buttons; `deletingIds` disables one
  // row's ✕ while its delete is in flight. The refs hold the in-flight
  // flag and the current submission's idempotency key across renders
  // without re-rendering on every keystroke.
  const [logging, setLogging] = useState(false)
  const [deletingIds, setDeletingIds] = useState(new Set())
  const addInFlightRef = useRef(false)
  const submissionKeyRef = useRef(null)

  useEffect(() => {
    const loadTodayMeals = async () => {
      try {
        setLoading(true)
        setError('')
        const meals = await getMeals()
        // Goal via the SAME chain as the dashboard (getTodayNutrition +
        // /api/stats fallback — both read the user's saved calorieGoal),
        // awaited instead of the old fire-and-forget fetch whose swallowed
        // error left the goal null while the dashboard showed 2,010.
        try {
          const today = await getTodayNutrition()
          let goal = today?.goalCalories ?? null
          if (goal == null) {
            const stats = await api.get('/api/stats').then(r => r.data).catch(() => null)
            goal = stats?.calorieGoal ?? null
          }
          if (goal != null) setGoalCalories(goal)
        } catch { /* goal stays null → "no goal yet" after load */ }
        if (meals) {
          // Group meals by type and filter for today (local timezone, not UTC)
          const now = new Date()
          const todayMeals = meals.filter(meal => {
            if (!meal.date) return false
            const md = new Date(meal.date)
            return md.getFullYear() === now.getFullYear() &&
                   md.getMonth() === now.getMonth() &&
                   md.getDate() === now.getDate()
          })
          setLogged(todayMeals)
        }
      } catch (err) {
        console.error('Meal load error:', err)
        setError('Failed to load meals')
      } finally {
        setGoalLoaded(true)
        setLoading(false)
      }
    }

    loadTodayMeals()
  }, [])

  const searching = search.trim().length > 0
  const results = searching ? searchFoods(search) : []
  const favList = favOnly ? getFavoriteFoods() : []

  useEffect(() => {
    if (browseOpen) {
      setRecents(getRecentFoods())
      setFavs(getFavoriteFoods())
      setFavOnly(false)
      setPortionFood(null)
      setPortion(1)
    }
  }, [browseOpen])

  // Focus the page search bar (sticky bar / "+ Add" entry points).
  const openSearch = (mealType) => {
    if (mealType) setActiveMeal(mealType)
    setBrowseOpen(true)
    requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true })
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }
  const closeBrowse = () => {
    setBrowseOpen(false)
    setSearch('')
    setFavOnly(false)
    searchInputRef.current?.blur()
  }

  const totals = logged.reduce((acc, m) => ({
    calories: acc.calories + m.calories,
    protein: acc.protein + m.protein,
    carbs: acc.carbs + m.carbs,
    fat: acc.fat + m.fat,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 })

  const addFood = async (food, source = 'food-db') => {
    // foods-db uses kcal/p/c/f; backend expects calories/protein/carbs/fat.
    // Turn 20 — source is stored on the meal: AI entries are estimates and
    // the log tags them "(est.)". Food-DB picks are the default; the custom
    // form passes 'manual', the photo flow 'ai-photo' (or 'food-db' when
    // the DB reconciled the macros).
    const mealData = {
      name: food.name,
      calories: Math.round(food.kcal ?? food.calories ?? 0),
      protein: food.p ?? food.protein ?? 0,
      carbs: food.c ?? food.carbs ?? 0,
      fat: food.f ?? food.fat ?? 0,
      mealType: activeMeal,
      source,
    }
    // Turn 21 — BUG 1 root cause: this handler fired one POST per click
    // with no in-flight lock and no idempotency key, and the backend
    // created a row per POST. A double-click (or a retry after a slow
    // response) logged the same meal twice, three times, … — daily totals
    // climbed 1,600 → 4,640 → 5,920 kcal. Now: while a submission is in
    // flight every further call is ignored, the Log button is disabled
    // with "Logging meal…", and the request carries one Idempotency-Key
    // per intended submission. Retrying the SAME submission after a
    // failure reuses its key (a first request that actually landed is
    // replayed, not duplicated); a new submission gets a fresh key, so
    // intentionally logging the same food again still creates a row.
    if (addInFlightRef.current) return false
    addInFlightRef.current = true
    setLogging(true)
    const signature = JSON.stringify(mealData)
    const keyed = nextIdempotencyKey(submissionKeyRef.current, signature)
    submissionKeyRef.current = keyed
    setLogError('')
    try {
      const res = await logMeal(mealData, { idempotencyKey: keyed.key })
      if (res && res.data && res.data.id) {
        // Only a confirmed save joins the list — a failed save used to be
        // added anyway with a temp id, so the totals looked saved while the
        // meal vanished on refresh. appendMealOnce also guards against a
        // late duplicate response re-adding an id that is already listed.
        addRecentFood(food.name)
        setRecents(getRecentFoods())
        setLogged(prev => appendMealOnce(prev, res.data))
        if (food._macrosUnknown && res.data.id)
          setMacrosUnknownIds(prev => new Set(prev).add(res.data.id))
        submissionKeyRef.current = null // success: the next log is a new submission
        setBrowseOpen(false)
        setPortionFood(null)
        setSearch('')
        try { window.dispatchEvent(new CustomEvent('nutriai:meals-changed')) } catch {}
        return true
      } else {
        setLogError('Could not save that meal — it was not added. Please try again.')
        return false
      }
    } catch (err) {
      console.error('Failed to log meal to backend:', err)
      setLogError(err?.response?.data?.error || 'Could not save that meal — it was not added. Check your connection and try again.')
      return false
    } finally {
      addInFlightRef.current = false
      setLogging(false)
    }
  }

  // Voice logging: speech → search text → the page's existing food-search flow.
  const recognitionRef = useRef(null)

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setVoiceError('Voice input is not supported in this browser — please type instead.')
      return
    }
    if (recognitionRef.current) return // already listening
    const rec = new SR()
    recognitionRef.current = rec
    rec.lang = 'en-GB'
    rec.interimResults = false
    rec.maxAlternatives = 1
    setListening(true)
    setVoiceError('')
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript
      if (transcript) {
        // Reuse the existing text flow: fill the search box and open the
        // food picker so matching entries are shown for one tap to log.
        setSearch(transcript)
        setBrowseOpen(true)
      }
    }
    rec.onerror = () => {
      setVoiceError('Could not hear you — please try again or type instead.')
    }
    rec.onend = () => {
      recognitionRef.current = null
      setListening(false)
    }
    try { rec.start() } catch {
      recognitionRef.current = null
      setListening(false)
    }
  }

  const [customError, setCustomError] = useState('')
  // Backend ids of AI-photo-detected meals: their macros are unknown (vision
  // returns name + calories only), shown as a tag on the row.
  const [macrosUnknownIds, setMacrosUnknownIds] = useState(new Set())
  const [scanNote, setScanNote] = useState('')
  const [logError, setLogError] = useState('')
  const addCustom = async () => {
    if (!custom.name.trim() || !custom.calories) {
      setCustomError('Please enter a food name and calories.')
      return
    }
    setCustomError('')
    const saved = await addFood({
      name: custom.name,
      calories: parseInt(custom.calories) || 0,
      protein: parseInt(custom.protein) || 0,
      carbs: parseInt(custom.carbs) || 0,
      fat: parseInt(custom.fat) || 0,
      emoji: '🍽️'
    }, 'manual')
    // Keep the user's input when the save failed so they can retry.
    if (saved) {
      setCustom({ name: '', calories: '', protein: '', carbs: '', fat: '' })
      setShowCustom(false)
    }
  }

  // Turn 21 — BUG 2 root cause, rewritten by id. The old version removed
  // by INDEX and looked the row up again by NAME when rendering, so with
  // two identical foods it deleted the wrong row — and it treated ANY
  // delete error as a failure and silently put the entry back. A repeat
  // delete answers 404 ("already gone"), which the old catch read as a
  // failure: the second tap on the same ✕, or a retried request,
  // resurrected a meal the server had already deleted. That was the
  // "automatic undo". Now: one entry, one id, one in-flight delete;
  // 404 means already deleted (success — the row stays gone); only a
  // genuine failure (network / 500) restores the row, and then only with
  // an explicit error banner, never silently.
  const removeFood = async (id) => {
    if (!id || deletingIds.has(id)) return
    const { list: afterRemove, removed, index } = removeMealById(logged, id)
    if (!removed) return

    setDeletingIds(prev => new Set(prev).add(id))
    setLogged(afterRemove)
    try {
      await deleteMeal(id)
      try { window.dispatchEvent(new CustomEvent('nutriai:meals-changed')) } catch {}
    } catch (err) {
      if (isAlreadyDeletedError(err)) {
        // Already gone server-side (repeat/retried delete) — success.
        try { window.dispatchEvent(new CustomEvent('nutriai:meals-changed')) } catch {}
      } else {
        console.error('Failed to delete meal from backend:', err)
        setLogged(prev => reinsertMeal(prev, removed, index))
        setLogError(`Could not delete “${removed.name}” — it is still in your log. Check your connection and try again.`)
      }
    } finally {
      setDeletingIds(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const toggleFav = (name) => {
    toggleFavorite(name)
    setFavs(getFavoriteFoods())
  }

  const renderFoodRow = (food) => {
    const fav = isFavorite(food.name)
    return (
      <div
        key={food.name}
        onClick={() => { setPortionFood(food); setPortion(1) }}
        role="button"
        tabIndex={0}
        aria-label={`Log ${food.name}, ${food.kcal} kilocalories`}
        onKeyDown={(e) => { if (e.key === 'Enter') { setPortionFood(food); setPortion(1) } }}
        className="ml-food-row"
      >
        <div className="ml-food-main">
          <span className="ml-food-emoji" aria-hidden="true">{food.emoji}</span>
          <div className="ml-food-text">
            <div className="ml-food-name">{food.name}</div>
            <div className="ml-food-sub">
              {food.serving} · P:{food.p}g · C:{food.c}g · F:{food.f}g
            </div>
          </div>
        </div>
        <div className="ml-food-side">
          <button
            className="ml-fav-btn"
            aria-label={fav ? `Remove ${food.name} from favorites` : `Add ${food.name} to favorites`}
            aria-pressed={fav}
            onClick={(e) => { e.stopPropagation(); toggleFav(food.name) }}
            style={{ opacity: fav ? 1 : 0.35 }}
          >{fav ? '⭐' : '☆'}</button>
          <div className="ml-food-kcal">
            <b>{food.kcal}</b>
            <span>kcal</span>
          </div>
          <button
            className="ml-plus-btn"
            aria-label={`Choose portion for ${food.name}`}
            onClick={() => { setPortionFood(food); setPortion(1) }}
          >+</button>
        </div>
      </div>
    )
  }

  const mealGroups = MEAL_TYPES.map(type => ({
    type,
    items: logged.filter(l => l.mealType === type),
    total: logged.filter(l => l.mealType === type).reduce((a, m) => a + m.calories, 0)
  }))

  return (
      <div className="ml-root">
      <ScenicBackdrop />

        {/* HEADER — one title row; no entrance fade on the text (slice-2/3
            lesson: the fixed ScenicBackdrop veil washed the old header out).
            Voice / Scan are compact icon actions; logging itself lives in
            the search bar + sticky bar below. */}
        <header className="ml-header">
          <div className="ml-header-text">
            <h1 className="ml-title">Log a meal</h1>
            <p className="ml-subtitle">Track nutrition for today</p>
          </div>
          <div className="ml-header-actions">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={startVoice}
              title={listening ? 'Listening…' : 'Log by voice'}
              data-listening={listening}
              className="ml-icon-btn"
              aria-label={listening ? 'Listening…' : 'Log by voice'}>
              <motion.span
                animate={listening ? { scale: [1, 1.3, 1] } : {}}
                transition={listening ? { duration: 1, repeat: Infinity } : {}}
              >🎙️</motion.span>
              <span className="ml-icon-btn-label">{listening ? 'Listening…' : 'Voice'}</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => { setShowCamera(true) }}
              className="ml-icon-btn"
              aria-label="Scan food with camera"
              title="Scan food">
              📸 <span className="ml-icon-btn-label">Scan</span>
            </motion.button>
          </div>
        </header>

        {/* VOICE ERROR */}
        {voiceError && (
          <div className="ml-banner ml-banner--error" role="alert">
            <span>{voiceError}</span>
            <button onClick={() => setVoiceError('')} aria-label="Dismiss">✕</button>
          </div>
        )}

        {logError && (
          <div className="ml-banner ml-banner--error" role="alert">
            <span>{logError}</span>
            <button onClick={() => setLogError('')} aria-label="Dismiss">✕</button>
          </div>
        )}

        {scanNote && (
          <div className="ml-banner ml-banner--note">
            <span>{scanNote}</span>
            <button onClick={() => setScanNote('')} aria-label="Dismiss">✕</button>
          </div>
        )}

        {/* SEARCH-FIRST (mockup 05) — the bar lives on the page; typing or
            focusing it opens the results card under the chips. */}
        <div className="ml-search-wrap">
          <div className="ml-search">
            <span className="ml-search-icon" aria-hidden="true">🔍</span>
            <input
              ref={searchInputRef}
              placeholder="Search foods — try Jeera Rice"
              aria-label="Search foods"
              value={search}
              onChange={e => { setSearch(e.target.value); setFavOnly(false); setBrowseOpen(true) }}
              onFocus={() => setBrowseOpen(true)}
            />
            {search && (
              <button
                className="ml-search-clear"
                onClick={() => { setSearch(''); setFavOnly(false); searchInputRef.current?.focus() }}
                aria-label="Clear search"
              >✕</button>
            )}
            <button
              className="ml-fav-toggle"
              data-active={favOnly}
              onClick={() => { setFavOnly(v => !v); setBrowseOpen(true) }}
              aria-pressed={favOnly}
              aria-label="Show favorites only"
              title="Favorites only"
            >⭐</button>
          </div>
        </div>

        {/* MEAL TYPE CHIPS */}
        <div className="ml-chips" role="group" aria-label="Meal type">
          {MEAL_TYPES.map(type => {
            const count = logged.filter(l => l.mealType === type).length
            const active = activeMeal === type
            return (
              <motion.button
                key={type}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveMeal(type)}
                data-active={active}
                aria-pressed={active}
                className="ml-chip">
                {MEAL_LABELS[type]}
                {count > 0 && (
                  <span className="ml-chip-count">{count}</span>
                )}
              </motion.button>
            )
          })}
        </div>

        {/* RESULTS / BROWSE CARD */}
        <AnimatePresence>
          {browseOpen && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass ml-card ml-results"
              aria-label={`Add food to ${MEAL_LABELS[activeMeal]}`}
            >
              <div className="ml-results-head">
                <h2 className="ml-results-title">
                  Add to {MEAL_LABELS[activeMeal]}
                </h2>
                <button
                  className="ml-close-btn"
                  onClick={closeBrowse}
                  aria-label="Close food search">✕</button>
              </div>

              <button
                className="ml-custom-btn"
                onClick={() => { setShowCustom(true); setBrowseOpen(false) }}
              >
                + Add Custom Food
              </button>

              <div className="ml-results-list">
                {!searching && !favOnly && (
                  <>
                    {favs.length > 0 && (<><div className="ml-section-title">⭐ Favorites</div>{favs.map(renderFoodRow)}</>)}
                    {recents.length > 0 && (<><div className="ml-section-title">🕘 Recently logged</div>{recents.map(renderFoodRow)}</>)}
                    {favs.length === 0 && recents.length === 0 && (
                      <div className="ml-empty-hint">
                        Search 140+ Indian &amp; global foods above —<br />or tap ☆ on any food to pin it here.
                      </div>
                    )}
                  </>
                )}
                {searching && results.length === 0 && (
                  <div className="ml-empty-hint">
                    No matches for “{search}”.<br />Try “Add Custom Food” above — or check spelling.
                  </div>
                )}
                {(searching ? results : favOnly ? favList : []).map(renderFoodRow)}
                {favOnly && favList.length === 0 && (
                  <div className="ml-empty-hint">
                    No favorites yet — tap ☆ on any food to pin it.
                  </div>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* TODAY SO FAR (mockup 05) */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass ml-card ml-today"
          aria-label="Today so far"
        >
          <h2 className="ml-today-title">Today so far</h2>
          <div className="ml-today-top">
            <div className="ml-today-line">
              {Number(totals.calories || 0).toLocaleString('en-GB')} <span>/ {goalCalories ? `${goalCalories.toLocaleString('en-GB')} kcal` : goalLoaded ? 'no goal yet' : '…'}</span>
            </div>
            <span className="ml-today-pct">
              {goalCalories ? `${Math.round((totals.calories / goalCalories) * 100)}% of goal` : '—'}
            </span>
          </div>
          <div className="ml-today-bar">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${goalCalories ? Math.min((totals.calories / goalCalories) * 100, 100) : 0}%` }}
              transition={{ duration: 1 }}
              className="ml-today-fill"
            />
          </div>
          <div className="ml-macros">
            {[
              { label: 'Protein', val: totals.protein, color: 'var(--accent)', unit: 'g' },
              { label: 'Carbs', val: totals.carbs, color: 'var(--pop-amber)', unit: 'g' },
              { label: 'Fat', val: totals.fat, color: 'var(--pop-violet)', unit: 'g' },
            ].map(m => (
              <div key={m.label} className="ml-macro">
                <b style={{ color: m.color }}>{m.val}{m.unit}</b>
                <span>{m.label}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* MEAL GROUPS — logged food today, with delete (Turn 21). */}
        <div className="ml-groups">
          {mealGroups.map((group, gi) => (
            <motion.div
              key={group.type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: gi * 0.1 }}
              className="glass ml-card"
            >
              <div className="ml-group-head">
                <div className="ml-group-title">
                  {MEAL_EMOJI[group.type]} {MEAL_LABELS[group.type]}
                </div>
                <div className="ml-group-side">
                  <span className="ml-group-kcal">
                    {group.total} kcal
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => openSearch(group.type)}
                    className="ml-add-btn"
                    aria-label={`Add food to ${MEAL_LABELS[group.type]}`}
                  >+ Add</motion.button>
                </div>
              </div>

              {group.items.length === 0 ? (
                <div className="ml-empty">
                  No foods logged yet
                </div>
              ) : (
                <AnimatePresence>
                  {group.items.map((item, idx) => {
                    // Turn 21 — rows are keyed and deleted by their stable
                    // backend id. The old code recomputed an index by NAME
                    // (counting same-name rows), so with two identical foods
                    // the ✕ deleted the wrong row.
                    const isDeleting = item.id != null && deletingIds.has(item.id)
                    return (
                      <motion.div
                        key={item.id ?? `${item.name}-${idx}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: idx * 0.05 }}
                        className="ml-logged-row"
                      >
                        <div className="ml-logged-main">
                          <span className="ml-logged-emoji">{item.emoji}</span>
                          <div style={{ minWidth: 0 }}>
                            <div className="ml-logged-name">{item.name}</div>
                            <div className="ml-logged-sub">
                              P:{item.protein}g · C:{item.carbs}g · F:{item.fat}g
                              {/* Turn 20 — AI entries are estimates: tag them
                                  in the log. The source is stored on the meal
                                  (see Meal.source), so the tag survives refresh. */}
                              {typeof item.source === 'string' && item.source.startsWith('ai-') && (
                                <span className="ml-est">· est.</span>
                              )}
                              {macrosUnknownIds.has(item.id) && (
                                <span className="ml-est">· macros unknown</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="ml-logged-side">
                          <span className="ml-logged-kcal">
                            {item.calories}
                          </span>
                          <button
                            className="ml-delete-btn"
                            onClick={() => removeFood(item.id)}
                            disabled={!item.id || isDeleting}
                            aria-label={isDeleting ? `Deleting ${item.name}…` : `Delete ${item.name}`}
                            title={isDeleting ? 'Deleting…' : 'Delete'}
                          >{isDeleting ? '…' : '✕'}</button>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              )}
            </motion.div>
          ))}
        </div>

        {/* STICKY GRADIENT LOG BAR — thumb reach, above the bottom nav. */}
        <div className="ml-sticky-bar">
          <button
            className="ml-sticky-btn"
            onClick={() => openSearch()}
          >＋ Log to {MEAL_LABELS[activeMeal]}</button>
        </div>
        {/* Spacer so the fixed bar (phones) never covers the last meal
            section: the bar floats 76px + safe-area above the viewport
            bottom, and the page's own bottom padding alone is short of
            that on notched phones. Zero-height on desktop, where the bar
            is in-flow. */}
        <div aria-hidden="true" className="ml-sticky-spacer" />

        {/* FOOD DETAIL — bottom sheet on ≤768px, centred modal on desktop. */}
        <SheetPortal>
        <AnimatePresence>
          {portionFood && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="ml-sheet-overlay"
              onClick={(e) => e.target === e.currentTarget && setPortionFood(null)}
            >
              <motion.div
                initial={{ opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 48 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="ml-sheet"
                role="dialog"
                aria-modal="true"
                aria-label={`${portionFood.name} — choose portion`}
              >
                <div className="ml-sheet-handle" aria-hidden="true" />
                <button
                  className="ml-back-btn"
                  onClick={() => setPortionFood(null)}
                  aria-label="Back to food list"
                >← Back to results</button>
                <div className="ml-sheet-food">
                  <span className="ml-food-emoji" aria-hidden="true">{portionFood.emoji}</span>
                  <div>
                    <div className="ml-sheet-food-name">{portionFood.name}</div>
                    <div className="ml-sheet-food-sub">per {portionFood.serving}</div>
                  </div>
                </div>
                <div className="ml-portion-pills" role="group" aria-label="Portion size">
                  {PORTIONS.map(p => (
                    <button
                      key={p.factor}
                      onClick={() => setPortion(p.factor)}
                      aria-pressed={portion === p.factor}
                      data-active={portion === p.factor}
                      className="ml-portion-pill"
                    >{p.label}</button>
                  ))}
                </div>
                {(() => {
                  const s = scaleFood(portionFood, portion)
                  return (
                    <div className="ml-portion-macros">
                      {[['kcal', s.kcal, '#FF6B5E'], ['Protein', `${s.p}g`, '#7B61FF'], ['Carbs', `${s.c}g`, '#2FBF9B'], ['Fat', `${s.f}g`, '#FFB020']].map(([l, v, c]) => (
                        <div key={l} className="ml-macro">
                          <b style={{ color: c }}>{v}</b>
                          <span>{l}</span>
                        </div>
                      ))}
                    </div>
                  )
                })()}
                <button
                  className="ml-log-btn"
                  onClick={() => { addFood(scaleFood(portionFood, portion)) }}
                  disabled={logging}
                >{logging ? 'Logging meal…' : `Log ${portion}× to ${MEAL_LABELS[activeMeal]}`}</button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </SheetPortal>

        {/* CUSTOM FOOD — bottom sheet on ≤768px, centred modal on desktop. */}
        <SheetPortal>
        <AnimatePresence>
          {showCustom && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="ml-sheet-overlay"
              onClick={(e) => e.target === e.currentTarget && setShowCustom(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 48 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="ml-sheet"
                role="dialog"
                aria-modal="true"
                aria-label="Custom food"
              >
                <div className="ml-sheet-handle" aria-hidden="true" />
                <div className="ml-sheet-head">
                  <h2 className="ml-sheet-title">Custom Food</h2>
                  <button className="ml-sheet-close" onClick={() => setShowCustom(false)} aria-label="Close">✕</button>
                </div>
                {[
                  { key: 'name', label: 'Food Name', placeholder: 'e.g. Homemade Dal' },
                  { key: 'calories', label: 'Calories', placeholder: 'kcal' },
                  { key: 'protein', label: 'Protein (g)', placeholder: 'grams' },
                  { key: 'carbs', label: 'Carbs (g)', placeholder: 'grams' },
                  { key: 'fat', label: 'Fat (g)', placeholder: 'grams' },
                ].map(f => (
                  <div key={f.key} className="ml-field">
                    <label>{f.label}</label>
                    <input
                      className="ml-input"
                      placeholder={f.placeholder}
                      value={custom[f.key]}
                      onChange={e => setCustom(prev => ({ ...prev, [f.key]: e.target.value }))}
                    />
                  </div>
                ))}
                {customError && (
                  <div className="ml-field-error">{customError}</div>
                )}
                <button
                  className="ml-log-btn"
                  onClick={addCustom}
                  disabled={logging}
                  style={{ marginTop: '8px', background: 'linear-gradient(135deg,var(--pop-coral),var(--pop-amber))', color: '#000' }}
                >{logging ? 'Logging meal…' : 'Add Food ✓'}</button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </SheetPortal>

        {/* CAMERA — bottom sheet on ≤768px, centred modal on desktop. */}
        <SheetPortal>
        <AnimatePresence>
          {showCamera && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="ml-sheet-overlay"
              onClick={(e) => e.target === e.currentTarget && setShowCamera(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 48 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="ml-sheet"
                role="dialog"
                aria-modal="true"
                aria-label="Scan food"
                style={{ textAlign: 'center' }}
              >
                <div className="ml-sheet-handle" aria-hidden="true" />
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📸</div>
                <h2 className="ml-sheet-title" style={{ marginBottom: '8px' }}>
                  Scan Food
                </h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '0.9rem' }}>
                  Take a photo of your food and AI will detect calories automatically
                </p>
                <div
                  className="ml-dropzone"
                  data-scanning={isScanning}
                  onClick={() => !isScanning && document.getElementById('food-input').click()}
                >
                  <input
                    id="food-input"
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      // Reset so re-selecting the same photo retriggers onChange
                      e.target.value = ''
                      if (!file) return

                      setIsScanning(true)
                      setScanError('')
                      try {
                        const formData = new FormData()
                        formData.append('image', file)
                        const res = await ml.detect(formData)

                        // Backend returns { foods: [{ name, calories, protein, carbs, fat, confidence }] }
                        const foods = res.data?.foods || []
                        if (foods.length > 0) {
                          // Log every detected item (a plate photo often has several),
                          // highest confidence first
                          const sorted = [...foods].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))
                          let savedCount = 0
                          const norm = (n) => String(n || '').toLowerCase().replace(/\s*\([^)]*\)\s*/g, '').trim()
                          for (const item of sorted) {
                            const cal = Math.round(item.calories || 0)
                            let macros = null
                            // Turn 20 — reconcile against the food DB: when
                            // vision omits macros, the DB's numbers for the
                            // same dish (scaled to the detected calories) are
                            // the source, not the AI guess.
                            let source = 'ai-photo'
                            if (item.protein != null && item.carbs != null && item.fat != null) {
                              macros = { protein: item.protein, carbs: item.carbs, fat: item.fat, unknown: false }
                            } else {
                              // Fallback: same dish in the food database,
                              // scaled to the detected calories.
                              const hit = searchFoods(item.name || '', 1)[0]
                              if (hit && hit.kcal > 0 && cal > 0 &&
                                  (norm(hit.name) === norm(item.name) ||
                                   norm(hit.name).includes(norm(item.name)) ||
                                   norm(item.name).includes(norm(hit.name)))) {
                                const f = cal / hit.kcal
                                macros = {
                                  protein: Math.round(hit.p * f),
                                  carbs: Math.round(hit.c * f),
                                  fat: Math.round(hit.f * f),
                                  unknown: false,
                                }
                                source = 'food-db'
                              }
                            }
                            const ok = await addFood({
                              name: item.name || 'Detected Food',
                              calories: cal,
                              protein: macros?.protein ?? 0,
                              carbs: macros?.carbs ?? 0,
                              fat: macros?.fat ?? 0,
                              emoji: '🤖',
                              _macrosUnknown: !macros,
                            }, source)
                            if (ok) savedCount++
                          }
                          setShowCamera(false)
                          if (savedCount === sorted.length) {
                            setScanNote('Photo items logged. Where the AI or food database could estimate macros they are included; anything still unknown is tagged on its row.')
                          } else if (savedCount > 0) {
                            setScanNote(`Saved ${savedCount} of ${sorted.length} detected items — the rest could not be saved (see the error above).`)
                          }
                        } else {
                          setScanError('Could not identify food. Please try another photo.')
                        }
                      } catch (err) {
                        console.error('Scan error:', err)
                        setScanError('AI Service error. Please try again later.')
                      } finally {
                        setIsScanning(false)
                      }
                    }}
                  />
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>
                    {isScanning ? '🔍' : '🤖'}
                  </div>
                  <div className="ml-scan-title">
                    {isScanning ? 'AI is analyzing...' : 'Click to Upload Photo'}
                  </div>
                  {scanError && (
                    <div className="ml-scan-error">
                      {scanError}
                    </div>
                  )}
                  <div className="ml-scan-sub">
                    AI vision food detection
                  </div>
                </div>
                <button
                  className="ml-close-wide-btn"
                  onClick={() => setShowCamera(false)}
                >Close</button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </SheetPortal>

      </div>
  )
}
