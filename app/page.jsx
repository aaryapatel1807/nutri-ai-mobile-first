'use client'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Bot, Camera, Dumbbell, Flame, Eye, EyeOff, Mail, Lock, User, Sun, Moon, UtensilsCrossed,
} from 'lucide-react'
import { auth } from '../lib/api'
import GoogleSignIn from '../components/shared/GoogleSignIn'
import ScenicBackdrop from '../components/shared/ScenicBackdrop'
import { useTheme } from '../components/shared/ThemeContext'
import Wordmark from '../components/shared/Wordmark'

/* ═══════════════════════════════════════════════════════════════════
   NutriAI — cinematic 3D storytelling landing.
   Theme-aware: charcoal cinematic in dark mode, warm paper in light
   mode — the root, glass and inputs resolve through the theme tokens,
   so Light Mode is light everywhere, not just in the sign-in card.
   Electric blue rationed (CTAs, rings, key numerals only).
   Reduced-motion: static composed states, no scroll-driven animation.
   ═══════════════════════════════════════════════════════════════════ */

/* Turn 15: the landing's coral accents now resolve through the shared token
   --pop-coral (globals.css) via color-mix, and CTAs already used
   --brand-gradient, so landing and app can never drift apart again.
   Turn 25: the landing is theme-aware like every other page — light by
   default (the app's --bg-primary/--text-primary tokens), charcoal
   (#141210 ≈ app dark surface) only under html[data-theme="dark"]. Before
   this, .nl-root was hardcoded charcoal, so in Light Mode only the
   sign-in card went white while the rest of the landing stayed black.
   Trial slice 1 (mobile-first): the root is transparent so the shared
   frosted backdrop (layout.jsx) shows through, the hero + sign-in card
   stack in one column at 390px, and the marketing sections are replaced
   by the mockup's feature chips. The old desktop squeeze transform is
   gone; layout is CSS-first (mobile base, min-width enhancements). */

const LANDING_CSS = `
/* Trial slice 1 — mobile-first landing: the root is transparent so the
   shared frosted backdrop (layout.jsx) shows through, like the mockup's
   soft pastel blobs. No squeeze transform, no desktop-first overrides. */
.nl-root { position:relative; z-index:1; background:transparent; color:var(--text-primary); font-family:'Satoshi',sans-serif; overflow-x:clip; }
.nl-root ::selection { background:color-mix(in srgb, var(--pop-coral) 35%, transparent); color:#141210; }
.nl-campaign { font-family:'Clash Display',sans-serif; font-weight:700; text-transform:uppercase; line-height:.92; letter-spacing:-.015em; }
.nl-tnum { font-variant-numeric:tabular-nums; }
/* One column, 16px gutters, 480px cap on phones; the page widens ≥960px.
   Positioned above the fixed ScenicBackdrop (z-index 0): without this,
   the backdrop's veil paints over the in-flow hero text and washes it
   out — the frost stays visible through the page's transparent gaps. */
.nl-page { position:relative; z-index:1; max-width:480px; margin:0 auto; padding:0 16px calc(28px + env(safe-area-inset-bottom, 0px)); display:flex; flex-direction:column; }
.nl-topbar { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:20px 0 4px; min-height:88px; }
.nl-hero { padding:20px 0 24px; }
.nl-hero-title { margin:0; font-size:clamp(2.75rem, 12.5vw, 3.4rem); }
.nl-grad { background:var(--brand-gradient); -webkit-background-clip:text; background-clip:text; color:transparent; }
.nl-hero-sub { margin:18px 0 0; font-size:1.05rem; line-height:1.6; color:var(--text-muted); max-width:34ch; }
.nl-cta { background:var(--brand-gradient); color:#FFFFFF; font-weight:800; border:none; border-radius:14px; cursor:pointer; transition:transform .15s ease, box-shadow .2s ease; box-shadow:0 0 0 color-mix(in srgb, var(--pop-coral) 0%, transparent); white-space:nowrap; }
.nl-cta:hover { box-shadow:0 0 32px color-mix(in srgb, var(--pop-coral) 35%, transparent); }
.nl-cta:active { transform:scale(.97); }
.nl-cta:disabled { opacity:.6; cursor:wait; }
/* ── Auth section theme variables: dark default; light via prefers-color-scheme or [data-theme] ── */
.nl-auth {
  --auth-card-bg:rgba(20,15,15,0.6);
  --auth-card-filter:blur(20px) saturate(1.25);
  --auth-card-border:1px solid rgba(255,160,110,0.35);
  --auth-card-shadow:0 0 90px rgba(255,120,60,.14), 0 24px 60px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08);
  --auth-inner-border:1px solid rgba(255,160,110,.16);
  --auth-badge-bg:rgba(255,255,255,.06);
  --auth-badge-border:1px solid rgba(255,180,120,.45);
  --auth-badge-shadow:0 0 24px rgba(255,140,80,.25), inset 0 1px 0 rgba(255,255,255,.12);
  --auth-heading:#FFFFFF;
  --auth-sub:#A8A29E;
  --auth-input-bg:rgba(255,255,255,.06);
  --auth-input-border:1px solid rgba(255,255,255,.12);
  --auth-input-shadow:none;
  --auth-input-color:#FFF7ED;
  --auth-input-icon:#8A847E;
  --auth-input-placeholder:#6B6560;
  --auth-input-focus-border:color-mix(in srgb, var(--pop-coral) 55%, transparent);
  --auth-input-focus-ring:0 0 0 4px color-mix(in srgb, var(--pop-coral) 15%, transparent);
  --auth-input-focus-bg:rgba(255,255,255,.09);
  --auth-btn-shadow:0 8px 28px rgba(255,95,109,.35), inset 0 1px 0 rgba(255,255,255,.25);
  --auth-link:#FF7A45;
  --auth-error-bg:rgba(239,68,68,.1);
  --auth-error-border:1px solid rgba(239,68,68,.35);
  --auth-error-color:#F87171;
  --auth-show-bg:rgba(18,14,14,.85);
  --auth-show-filter:blur(8px);
  --auth-show-border:1px solid rgba(255,160,110,.20);
  --auth-show-shadow:0 24px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06);
  --auth-ink:#FFFFFF;
  --auth-kicker:#D9A08A;
  --auth-kcal:#FF8A3C;
  --auth-macro-label:#A8A29E;
  --auth-track:rgba(255,255,255,.12);
  --auth-logged:#4ADE80;
  --auth-sets:#A8A29E;
  --auth-flame:#FF8A3C;
  --auth-quote:#D8D2CA;
  --auth-cite:#8A847E;
}
@media (prefers-color-scheme: light) {
  .nl-auth {
    --auth-card-bg:rgba(255,255,255,0.65);
    --auth-card-filter:blur(20px) saturate(1.2);
    --auth-card-border:1px solid rgba(255,140,90,0.45);
    --auth-card-shadow:0 20px 60px rgba(200,110,80,0.18), inset 0 1px 0 rgba(255,255,255,.7);
    --auth-inner-border:1px solid rgba(255,140,90,0.30);
    --auth-badge-bg:#FFFFFF;
    --auth-badge-border:1px solid rgba(255,140,90,.4);
    --auth-badge-shadow:0 6px 16px rgba(200,110,80,.15);
    --auth-heading:#1F1A1A;
    --auth-sub:#5A4E4A;
    --auth-input-bg:#FFFFFF;
    --auth-input-border:1.5px solid rgba(120,80,60,0.25);
    --auth-input-shadow:0 2px 6px rgba(120,80,60,0.08);
    --auth-input-color:#1F1A1A;
    --auth-input-icon:#8A7C77;
    --auth-input-placeholder:#8A7C77;
    --auth-input-focus-border:#FF7A45;
    --auth-input-focus-ring:0 0 0 4px rgba(255,122,69,0.18);
    --auth-input-focus-bg:#FFFFFF;
    --auth-btn-shadow:0 8px 24px rgba(255,110,90,0.35), inset 0 1px 0 rgba(255,255,255,.25);
    --auth-link:#D14D1A;
    --auth-error-bg:rgba(239,68,68,.07);
    --auth-error-border:1px solid rgba(239,68,68,.3);
    --auth-error-color:#DC2626;
    --auth-show-bg:rgba(255,255,255,0.78);
    --auth-show-filter:blur(14px) saturate(1.2);
    --auth-show-border:1px solid rgba(255,140,90,0.35);
    --auth-show-shadow:0 20px 60px rgba(200,110,80,0.18), inset 0 1px 0 rgba(255,255,255,.7);
    --auth-ink:#1F1A1A;
    --auth-kicker:#F26B2E;
    --auth-kcal:#D9531F;
    --auth-macro-label:#6B5F5A;
    --auth-track:rgba(0,0,0,0.08);
    --auth-logged:#1E9E5A;
    --auth-sets:#6B5F5A;
    --auth-flame:#F26B2E;
    --auth-quote:#3A302D;
    --auth-cite:#8A7C77;
  }
}
html[data-theme="light"] .nl-auth {
  --auth-card-bg:rgba(255,255,255,0.65);
  --auth-card-filter:blur(20px) saturate(1.2);
  --auth-card-border:1px solid rgba(255,140,90,0.45);
  --auth-card-shadow:0 20px 60px rgba(200,110,80,0.18), inset 0 1px 0 rgba(255,255,255,.7);
  --auth-inner-border:1px solid rgba(255,140,90,0.30);
  --auth-badge-bg:#FFFFFF;
  --auth-badge-border:1px solid rgba(255,140,90,.4);
  --auth-badge-shadow:0 6px 16px rgba(200,110,80,.15);
  --auth-heading:#1F1A1A;
  --auth-sub:#5A4E4A;
  --auth-input-bg:#FFFFFF;
  --auth-input-border:1.5px solid rgba(120,80,60,0.25);
  --auth-input-shadow:0 2px 6px rgba(120,80,60,0.08);
  --auth-input-color:#1F1A1A;
  --auth-input-icon:#8A7C77;
  --auth-input-placeholder:#8A7C77;
  --auth-input-focus-border:#FF7A45;
  --auth-input-focus-ring:0 0 0 4px rgba(255,122,69,0.18);
  --auth-input-focus-bg:#FFFFFF;
  --auth-btn-shadow:0 8px 24px rgba(255,110,90,0.35), inset 0 1px 0 rgba(255,255,255,.25);
  --auth-link:#D14D1A;
  --auth-error-bg:rgba(239,68,68,.07);
  --auth-error-border:1px solid rgba(239,68,68,.3);
  --auth-error-color:#DC2626;
  --auth-show-bg:rgba(255,255,255,0.78);
  --auth-show-filter:blur(14px) saturate(1.2);
  --auth-show-border:1px solid rgba(255,140,90,0.35);
  --auth-show-shadow:0 20px 60px rgba(200,110,80,0.18), inset 0 1px 0 rgba(255,255,255,.7);
  --auth-ink:#1F1A1A;
  --auth-kicker:#F26B2E;
  --auth-kcal:#D9531F;
  --auth-macro-label:#6B5F5A;
  --auth-track:rgba(0,0,0,0.08);
  --auth-logged:#1E9E5A;
  --auth-sets:#6B5F5A;
  --auth-flame:#F26B2E;
  --auth-quote:#3A302D;
  --auth-cite:#8A7C77;
}
html[data-theme="dark"] .nl-auth {
  --auth-card-bg:rgba(20,15,15,0.6);
  --auth-card-filter:blur(20px) saturate(1.25);
  --auth-card-border:1px solid rgba(255,160,110,0.35);
  --auth-card-shadow:0 0 90px rgba(255,120,60,.14), 0 24px 60px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08);
  --auth-inner-border:1px solid rgba(255,160,110,.16);
  --auth-badge-bg:rgba(255,255,255,.06);
  --auth-badge-border:1px solid rgba(255,180,120,.45);
  --auth-badge-shadow:0 0 24px rgba(255,140,80,.25), inset 0 1px 0 rgba(255,255,255,.12);
  --auth-heading:#FFFFFF;
  --auth-sub:#A8A29E;
  --auth-input-bg:rgba(255,255,255,.06);
  --auth-input-border:1px solid rgba(255,255,255,.12);
  --auth-input-shadow:none;
  --auth-input-color:#FFF7ED;
  --auth-input-icon:#8A847E;
  --auth-input-placeholder:#6B6560;
  --auth-input-focus-border:color-mix(in srgb, var(--pop-coral) 55%, transparent);
  --auth-input-focus-ring:0 0 0 4px color-mix(in srgb, var(--pop-coral) 15%, transparent);
  --auth-input-focus-bg:rgba(255,255,255,.09);
  --auth-btn-shadow:0 8px 28px rgba(255,95,109,.35), inset 0 1px 0 rgba(255,255,255,.25);
  --auth-link:#FF7A45;
  --auth-error-bg:rgba(239,68,68,.1);
  --auth-error-border:1px solid rgba(239,68,68,.35);
  --auth-error-color:#F87171;
  --auth-show-bg:rgba(18,14,14,.85);
  --auth-show-filter:blur(8px);
  --auth-show-border:1px solid rgba(255,160,110,.20);
  --auth-show-shadow:0 24px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06);
  --auth-ink:#FFFFFF;
  --auth-kicker:#D9A08A;
  --auth-kcal:#FF8A3C;
  --auth-macro-label:#A8A29E;
  --auth-track:rgba(255,255,255,.12);
  --auth-logged:#4ADE80;
  --auth-sets:#A8A29E;
  --auth-flame:#FF8A3C;
  --auth-quote:#D8D2CA;
  --auth-cite:#8A847E;
}
.nl-authinput {
  width:100%; height:56px; padding:0 16px 0 50px; border-radius:14px;
  border:var(--auth-input-border); background:var(--auth-input-bg); box-shadow:var(--auth-input-shadow);
  color:var(--auth-input-color); font-size:.95rem; outline:none; box-sizing:border-box;
  transition:border-color .15s ease, background .15s ease, box-shadow .15s ease;
}
.nl-authinput::placeholder { color:var(--auth-input-placeholder); }
.nl-authinput:focus {
  border-color:var(--auth-input-focus-border);
  box-shadow:var(--auth-input-focus-ring), var(--auth-input-shadow);
  background:var(--auth-input-focus-bg);
}
.nl-authinput-pw { padding-right:56px; }
.nl-authicon { position:absolute; left:16px; top:50%; transform:translateY(-50%); color:var(--auth-input-icon); pointer-events:none; display:flex; }
.nl-autheye { position:absolute; right:2px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--auth-input-icon); display:flex; padding:16px; }
.nl-authtitle { font-size:1.5rem; }
@media (min-width:640px) { .nl-authtitle { font-size:1.75rem; } }
@keyframes nl-blink { 0%,100% { opacity:1; } 50% { opacity:0; } }
.nl-cursorblink { display:inline-block; width:2px; height:1.05em; background:#FF8A3C; margin-left:7px; vertical-align:-0.16em; animation:nl-blink 1.1s steps(2,jump-none) infinite; }
/* ── Mobile-first auth layout: one column on phones; the showcase cards
   are a desktop-only enhancement (≥960px), never a squeeze on small
   screens. The sign-in card is full-width up to 480px. ── */
.nl-auth-grid { position:relative; display:flex; flex-direction:column; align-items:center; gap:32px; }
.nl-auth-left { position:relative; width:100%; max-width:480px; }
.nl-auth-deco { display:none; }
.nl-auth-card { padding:28px 20px; }
@media (min-width:640px) {
  .nl-auth-card { padding:32px 44px; }
}
@media (min-width:960px) {
  .nl-page { max-width:1120px; }
  .nl-hero { text-align:center; padding:32px 0 36px; }
  .nl-hero-title { font-size:clamp(3.4rem, 6.5vw, 4.6rem); }
  .nl-hero-sub { margin-left:auto; margin-right:auto; }
  .nl-auth-grid { flex-direction:row; justify-content:center; align-items:center; gap:6vw; }
  .nl-auth-left { width:min(37vw, 580px); flex-shrink:0; }
  .nl-auth-deco { display:flex; flex-direction:column; align-items:center; justify-content:center; width:min(26vw, 400px); flex-shrink:0; align-self:flex-start; }
}
/* ── Feature chips (mockup 01): pastel pills that wrap, never clip. ── */
.nl-chips { display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin-top:28px; }
.nl-chip { display:inline-flex; align-items:center; gap:8px; min-height:48px; padding:12px 18px; border-radius:999px; font-size:.92rem; font-weight:700; color:#1C1917; }
.nl-chip-coral { background:var(--pop-coral-soft); }
.nl-chip-amber { background:var(--pop-amber-soft); }
.nl-chip-violet { background:var(--pop-violet-soft); }
/* ── Slim footer: the legal links stay, nothing else. ── */
.nl-footer { margin-top:36px; padding:20px 0 8px; border-top:1px solid var(--border); display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; }
.nl-footer nav { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 8px; }
.nl-footer a { color:var(--text-muted); text-decoration:none; font-size:.9rem; padding:12px 8px; }
.nl-footer-tag { color:var(--text-muted); font-size:.85rem; margin:0; }
`

/* ── Slim nav ─────────────────────────────────────────────── */
function useTypewriter(text, speed = 42) {
  const [out, setOut] = useState('')
  useEffect(() => {
    setOut('')
    let i = 0
    const id = setInterval(() => {
      i += 1
      setOut(text.slice(0, i))
      if (i >= text.length) clearInterval(id)
    }, speed)
    return () => clearInterval(id)
  }, [text])
  return out
}

const AUTH_QUOTES = {
  login: { text: 'Welcome back. Your streak missed you.', author: 'NutriAI' },
  signup: { text: 'Small logs, logged daily, beat perfect plans.', author: 'NutriAI' },
}

const SHOWCARD = {
  background: 'var(--auth-show-bg)',
  backdropFilter: 'var(--auth-show-filter)', WebkitBackdropFilter: 'var(--auth-show-filter)',
  border: 'var(--auth-show-border)',
  borderRadius: 24,
  boxShadow: 'var(--auth-show-shadow)',
  padding: '28px 30px',
  width: '100%', boxSizing: 'border-box',
}

function AuthScanCard() {
  return (
    <div style={SHOWCARD}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
        <Camera size={16} color="var(--auth-kicker)" />
        <span style={{ fontSize: '.72rem', fontWeight: 700, letterSpacing: '.2em', color: 'var(--auth-kicker)' }}>AI FOOD SCAN</span>
      </div>
      <div style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--auth-ink)' }}>Masala Dosa</div>
      <div className="nl-tnum" style={{ color: 'var(--auth-kcal)', fontWeight: 800, fontSize: '1.6rem', margin: '4px 0 16px', whiteSpace: 'nowrap' }}>
        320 kcal
      </div>
      {[['P', '8g', 10], ['C', '52g', 65], ['F', '9g', 25]].map(([k, g, w]) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <span style={{ fontSize: '.85rem', color: 'var(--auth-macro-label)', width: 12 }}>{k}</span>
          <div style={{ flex: 1, height: 6, borderRadius: 99, background: 'var(--auth-track)' }}>
            <div style={{ width: `${w}%`, height: '100%', borderRadius: 99, background: 'linear-gradient(90deg,#FF8A3C,#FF3D5E)' }} />
          </div>
          <span className="nl-tnum" style={{ fontSize: '.85rem', color: 'var(--auth-ink)', fontWeight: 600 }}>{g}</span>
        </div>
      ))}
      <div style={{ marginTop: 14, fontSize: '.85rem', color: 'var(--auth-logged)', fontWeight: 600 }}>✓ Logged to diary</div>
    </div>
  )
}

function AuthWorkoutCard() {
  return (
    <div style={SHOWCARD}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
        <Dumbbell size={16} color="var(--auth-kicker)" />
        <span style={{ fontSize: '.72rem', fontWeight: 700, letterSpacing: '.2em', color: 'var(--auth-kicker)' }}>WORKOUT</span>
        {/* Turn 14 — this card is an illustration, not a real log: 42:18 /
            312 kcal / 7 of 10 sets are invented numbers. Labelled Sample
            rather than presented as someone's workout. (The food-scan card
            above shows real DB values: Masala Dosa 320 kcal, 8P/52C/9F.) */}
        <span style={{ marginLeft: 'auto', fontSize: '.62rem', fontWeight: 800, letterSpacing: '.14em', color: 'var(--auth-sets)', border: '1px solid var(--auth-track)', borderRadius: 99, padding: '3px 8px' }}>SAMPLE</span>
      </div>
      <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--auth-ink)' }}>Push Day</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '6px 0 16px' }}>
        <span className="nl-tnum" style={{ color: 'var(--auth-ink)', fontWeight: 800, fontSize: '2.5rem', letterSpacing: '-.01em' }}>42:18</span>
        <span className="nl-tnum" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '.9rem', color: 'var(--auth-sets)' }}>
          <Flame size={14} color="var(--auth-flame)" /> 312 kcal
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: 'var(--auth-track)', overflow: 'hidden' }}>
        <div style={{ width: '70%', height: '100%', borderRadius: 99, background: 'linear-gradient(90deg,#FDB03C,#FF5F6D 55%,#8A63D2)' }} />
      </div>
      <div className="nl-tnum" style={{ marginTop: 10, fontSize: '.85rem', color: 'var(--auth-sets)' }}>7 / 10 sets done</div>
    </div>
  )
}

function AuthShowcase({ quote, author }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 24, width: '100%' }}>
      <AuthScanCard />
      <AuthWorkoutCard />
      <blockquote style={{ margin: '8px 0 0', width: '100%' }}>
        <p style={{ margin: 0, fontSize: '1rem', fontWeight: 400, color: 'var(--auth-quote)', lineHeight: 1.6 }}>
          &ldquo;{quote}&rdquo;<span className="nl-cursorblink" />
        </p>
        <cite style={{ display: 'block', marginTop: 10, fontSize: '.85rem', color: 'var(--auth-cite)', fontStyle: 'normal', textAlign: 'right' }}>
          — {author}
        </cite>
      </blockquote>
    </div>
  )
}

function AuthInput({ icon: Icon, ...props }) {
  return (
    <div style={{ position: 'relative' }}>
      <span className="nl-authicon"><Icon size={18} /></span>
      <input {...props} className="nl-authinput" />
    </div>
  )
}

function AuthPasswordInput({ show, onToggleShow, ...props }) {
  return (
    <div style={{ position: 'relative' }}>
      <span className="nl-authicon"><Lock size={18} /></span>
      <input {...props} type={show ? 'text' : 'password'} className="nl-authinput nl-authinput-pw" />
      <button type="button" onClick={onToggleShow} aria-label={show ? 'Hide password' : 'Show password'} className="nl-autheye">
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}

function AuthChapter() {
  const [isSignIn, setIsSignIn] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [showPw2, setShowPw2] = useState(false)
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [signupForm, setSignupForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })

  const quote = useTypewriter(AUTH_QUOTES[isSignIn ? 'login' : 'signup'].text)

  // Already signed in? Skip straight to the product.
  // Also restores an auth error across the api 401-interceptor reload.
  useEffect(() => {
    try {
      if (localStorage.getItem('nutriai_token')) { window.location.href = '/dashboard'; return }
      const pending = sessionStorage.getItem('nutriai_auth_error')
      if (pending) {
        sessionStorage.removeItem('nutriai_auth_error')
        setError(pending)
        setShake(true)
        setTimeout(() => setShake(false), 600)
        setTimeout(() => document.getElementById('auth')?.scrollIntoView({ behavior: 'auto', block: 'center' }), 60)
      }
    } catch { /* private mode */ }
  }, [])

  const fail = (msg) => {
    try { sessionStorage.setItem('nutriai_auth_error', msg) } catch { /* private mode */ }
    setError(msg)
    setShake(true)
    setTimeout(() => setShake(false), 600)
  }

  const persist = (data, { isSignup = false } = {}) => {
    // Safety net: a tokenless success (e.g. a stale backend) shows its
    // message instead of signing in. Re-registering an existing email now
    // returns 409 "account exists, sign in" via the error path instead.
    if (!data.token) {
      fail(data.message || 'Please sign in with your new account.')
      return
    }
    try { sessionStorage.removeItem('nutriai_auth_error') } catch { /* private mode */ }
    localStorage.setItem('nutriai_token', data.token)
    if (data.refreshToken) localStorage.setItem('nutriai_refresh', data.refreshToken)
    localStorage.setItem('nutriai_user', JSON.stringify(data.user))
    // New accounts go to onboarding first — it collects weight/height/goal
    // and writes personalised calorie + macro targets. The old code sent
    // every signup straight to the dashboard, so nobody ever saw
    // onboarding and everyone kept the flat 2000 kcal default.
    window.location.href = isSignup ? '/onboarding' : '/dashboard'
  }

  const handleLogin = async (e) => {
    e?.preventDefault()
    setLoading(true); setError('')
    try {
      const { data } = await auth.login({ email: loginForm.email, password: loginForm.password })
      persist(data)
    } catch (err) {
      fail(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  // One-tap guest access: no name, email or password. Turn 18 — a fresh
  // demo starts EMPTY (no height/weight/goals), so it goes through
  // onboarding like a real signup instead of landing on a dashboard full
  // of someone else's sample progress.
  const handleDemoLogin = async () => {
    setLoading(true); setError('')
    try {
      const { data } = await auth.demoLogin()
      persist(data, { isSignup: true })
    } catch (err) {
      fail(err.response?.data?.error || 'Demo login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (e) => {
    e?.preventDefault()
    setLoading(true); setError('')
    if (signupForm.password !== signupForm.confirmPassword) {
      setLoading(false)
      fail('Passwords do not match')
      return
    }
    try {
      const { data } = await auth.register({ name: signupForm.name, email: signupForm.email, password: signupForm.password })
      persist(data, { isSignup: true })
    } catch (err) {
      fail(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  // Google sign-in: a brand-new Google account goes to onboarding (like
  // a fresh signup); an existing linked account goes to the dashboard.
  const handleGoogleSuccess = (data) => {
    persist(data, { isSignup: data.isNewUser === true })
  }

  const toggleMode = (signIn) => {
    // Also drop the sessionStorage copy fail() saved for the 401-reload
    // restore — otherwise a failed sign-up's error (e.g. password length)
    // resurrects on the sign-in form after any reload.
    try { sessionStorage.removeItem('nutriai_auth_error') } catch { /* private mode */ }
    setIsSignIn(signIn); setError(''); setShowPw(false); setShowPw2(false)
  }

  return (
    <section id="auth" className="nl-auth" style={{ position: 'relative', boxSizing: 'border-box' }}>
      <div className="nl-auth-grid">

        {/* frosted form card with ambient blobs */}
        <div className="nl-auth-left">
          <motion.div
            animate={shake ? { x: [0, -12, 12, -9, 9, -5, 0] } : { x: 0 }}
            transition={{ duration: 0.45 }}
            className="nl-auth-card"
            style={{
              position: 'relative', borderRadius: 28, width: '100%', boxSizing: 'border-box',
              background: 'var(--auth-card-bg)',
              backdropFilter: 'var(--auth-card-filter)', WebkitBackdropFilter: 'var(--auth-card-filter)',
              border: 'var(--auth-card-border)',
              boxShadow: 'var(--auth-card-shadow)',
              overflow: 'hidden',
            }}
          >
            <div aria-hidden="true" style={{
              position: 'absolute', inset: 14, borderRadius: 18, pointerEvents: 'none',
              border: 'var(--auth-inner-border)',
            }} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', marginBottom: 24 }}>
              <Wordmark size={56} showText={false} />
              <h2 className="nl-authtitle" style={{ margin: 0, fontWeight: 800, color: 'var(--auth-heading)', letterSpacing: '-.01em' }}>
                {isSignIn ? 'Sign in to your account' : 'Create your account'}
              </h2>
              <p className="nl-authsub" style={{ margin: 0, fontSize: '.95rem', color: 'var(--auth-sub)' }}>
                {isSignIn ? 'Welcome back — your coach kept your seat warm.' : 'Free forever. No credit card, no catch.'}
              </p>
            </div>

            {error && (
              <div style={{
                background: 'var(--auth-error-bg)',
                border: 'var(--auth-error-border)',
                color: 'var(--auth-error-color)', padding: '12px 14px', borderRadius: 12, marginBottom: 18, fontSize: '.875rem', textAlign: 'center',
              }}>
                {error}
              </div>
            )}

            {isSignIn ? (
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AuthInput icon={Mail} type="email" placeholder="Email" autoComplete="email" required disabled={loading}
                  value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
                <AuthPasswordInput show={showPw} onToggleShow={() => setShowPw((s) => !s)} placeholder="Password"
                  autoComplete="current-password" required disabled={loading}
                  value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                <button type="submit" disabled={loading} className="nl-cta" style={{ height: 58, width: '100%', borderRadius: 999, border: 'none', cursor: 'pointer', fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--brand-gradient)', boxShadow: 'var(--auth-btn-shadow)' }}>
                  {loading ? 'Signing in…' : 'Sign In →'}
                </button>
                <div style={{ textAlign: 'right', marginTop: 10 }}>
                  <a href="/forgot-password" style={{ color: 'var(--auth-link)', fontSize: '.85rem', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 4px' }}>Forgot password?</a>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <AuthInput icon={User} type="text" placeholder="Full name" autoComplete="name" required disabled={loading}
                  value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} />
                <AuthInput icon={Mail} type="email" placeholder="Email" autoComplete="email" required disabled={loading}
                  value={signupForm.email} onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} />
                <AuthPasswordInput show={showPw} onToggleShow={() => setShowPw((s) => !s)} placeholder="Password"
                  autoComplete="new-password" required disabled={loading}
                  value={signupForm.password} onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} />
                <AuthPasswordInput show={showPw2} onToggleShow={() => setShowPw2((s) => !s)} placeholder="Confirm password"
                  autoComplete="new-password" required disabled={loading}
                  value={signupForm.confirmPassword} onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })} />
                <button type="submit" disabled={loading} className="nl-cta" style={{ height: 58, width: '100%', borderRadius: 999, border: 'none', cursor: 'pointer', fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--brand-gradient)', boxShadow: 'var(--auth-btn-shadow)' }}>
                  {loading ? 'Creating account…' : 'Sign Up →'}
                </button>
              </form>
            )}

            {/* Google sign-in (Turn 23) — hidden until GOOGLE_CLIENT_ID is
                set in Vercel; the button is Google's own rendered button. */}
            <GoogleSignIn
              isSignIn={isSignIn}
              disabled={loading}
              onSuccess={handleGoogleSuccess}
              onError={fail}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--auth-card-border-color, rgba(0,0,0,0.1))' }} />
              <span style={{ color: 'var(--auth-sub)', fontSize: '.8rem' }}>or</span>
              <div style={{ flex: 1, height: 1, background: 'var(--auth-card-border-color, rgba(0,0,0,0.1))' }} />
            </div>
            <button type="button" onClick={handleDemoLogin} disabled={loading} style={{
              height: 52, width: '100%', borderRadius: 999, cursor: 'pointer', fontSize: '1rem', fontWeight: 700,
              color: 'var(--auth-heading)', marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              background: 'transparent', border: '2px solid var(--auth-badge-border, rgba(0,0,0,0.12))',
            }}>
              {loading ? 'Opening demo…' : 'Try demo — no sign-up needed'}
            </button>
            <p style={{ textAlign: 'center', color: 'var(--auth-sub)', fontSize: '.78rem', margin: '10px 0 0' }}>
              Demo opens a fresh private guest account — nothing you log is shared with other guests. You can reset it anytime from your profile.
            </p>

            <p style={{ textAlign: 'center', color: 'var(--auth-sub)', fontSize: '.9rem', margin: '18px 0 0', whiteSpace: 'nowrap' }}>
              {isSignIn ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button onClick={() => toggleMode(!isSignIn)} style={{
                background: 'none', border: 'none', color: 'var(--auth-link)', fontWeight: 700, cursor: 'pointer',
                fontSize: '.9rem', textDecoration: 'underline', textUnderlineOffset: 4,
              }}>
                {isSignIn ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </motion.div>
        </div>

        {/* showcase cards + typewriter quote */}
        <div className="nl-auth-deco">
          <AuthShowcase quote={quote} author={AUTH_QUOTES[isSignIn ? 'login' : 'signup'].author} />
        </div>
      </div>
    </section>
  )
}


/* ── Theme toggle: sits in the top bar, 48px touch target ────────────── */
function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      style={{
        width: 48, height: 48, borderRadius: '50%', padding: 0, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        color: 'var(--text-primary)', cursor: 'pointer',
        transition: 'transform .2s ease, background .3s ease, border-color .3s ease',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.08)' }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)' }}
    >
      {dark ? <Sun size={20} strokeWidth={2} /> : <Moon size={20} strokeWidth={2} />}
    </button>
  )
}

/* ── Landing: hero + feature chips + slim footer (Trial slice 1) ─────── */
/* The page used to be a desktop marketing page (features grid, how-it-
   works, pricing). Per mockup 01 it is now the phone-first stack: logo +
   theme toggle, headline, sign-in card, feature chips. Everything claimed
   is a real, shipped feature — no invented stats or paid tiers. */
function LandingHero() {
  return (
    <section className="nl-hero">
      <h1 className="nl-campaign nl-hero-title">
        EAT THE FOOD<br />YOU <span className="nl-grad">LOVE</span>
      </h1>
      <p className="nl-hero-sub">
        Log food, workouts, sleep and weight — free forever.
      </p>
    </section>
  )
}

const FEATURE_CHIPS = [
  { icon: Bot, label: 'AI Coach', cls: 'nl-chip-coral', color: 'var(--pop-coral-deep)' },
  { icon: UtensilsCrossed, label: 'Meal Logger', cls: 'nl-chip-amber', color: 'var(--pop-amber-deep)' },
  { icon: Dumbbell, label: 'Workout Plans', cls: 'nl-chip-violet', color: 'var(--pop-violet-deep)' },
]

function LandingChips() {
  return (
    <section aria-label="What NutriAI does" className="nl-chips">
      {FEATURE_CHIPS.map(({ icon: Icon, label, cls, color }) => (
        <span key={label} className={`nl-chip ${cls}`}>
          <Icon size={18} color={color} aria-hidden="true" />
          {label}
        </span>
      ))}
    </section>
  )
}

function LandingFooter() {
  return (
    <footer className="nl-footer">
      <nav aria-label="Legal">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/help">Help</a>
        <a href="#top">Back to top ↑</a>
      </nav>
      <p className="nl-footer-tag">Track nutrition. Predict health. Get fit with AI.</p>
    </footer>
  )
}

/* ── Page composition: top bar + hero + sign-in + chips + footer ───────── */
export default function SignInPage() {
  return (
    <div className="nl-root" id="top">
      <style>{LANDING_CSS}</style>
      <ScenicBackdrop />
      <div className="nl-page">
        <header className="nl-topbar">
          <Wordmark size={36} />
          <ThemeToggle />
        </header>
        <LandingHero />
        <AuthChapter />
        <LandingChips />
        <LandingFooter />
      </div>
    </div>
  )
}
