# NutriAI — Mobile-First Trial

Phone-first rebuild of the NutriAI frontend. Trial site only — the live site
(https://nutriai-frontend-three.vercel.app) is untouched until Aarya decides.

- **Source:** fresh copy of `aaryapatel1807/nutri-ai` frontend at commit
  `1d6715a` (Turn 25: Light Mode is light on every page).
- **Backend:** unchanged, still in `nutri-ai`. This trial points at the live
  backend `https://nutriai-backend-nu.vercel.app` via
  `NEXT_PUBLIC_API_URL` (set in Vercel; never committed).
- **Design:** same warm-paper identity, rebuilt phone-first at 390px —
  see `../nutriai-mobile-first/PLAN.md` in the workspace (mockups + plan).
- **Build order:** landing → onboarding → dashboard → meal logger → coach
  → workout → profile, then the unmocked screens.

## Develop

```bash
npm ci
npm run dev
npm test        # vitest
npm run build
```
