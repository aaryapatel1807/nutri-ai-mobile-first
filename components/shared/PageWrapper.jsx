'use client'

// Trial slice 3 — CSS-first page frame (no useIsMobile ternaries).
// Layout CSS lives in app/globals.css (.pw-root / .pw-inner) so the rules
// never travel through a <style> tag (whose text mismatches between server
// and client render — a hydration error). Mobile base: 64px top clearance
// for the Navbar, 96px bottom clearance for the fixed bottom nav (its
// raised centre "+" Log button stands ~30px proud of the bar). Desktop
// (min-width 769px): 80px top, no bottom clearance, and the 260px sidebar
// offset unless the sidebar is collapsed (data-collapsed, a prop — not a
// viewport question, so it stays in JS).
export default function PageWrapper({ children, collapsed = false }) {
  return (
    <div className="pw-root" data-collapsed={collapsed}>
      <div className="pw-inner">
        {children}
      </div>
    </div>
  )
}
