// Greeting tests — the hour must be Asia/Kolkata (the user's local
// time), never the browser/machine timezone. These dates are chosen so a
// machine in UTC would answer differently from IST, pinning the fix for
// the "Good Morning at 12:17 IST" bug. Run with:
// npx vitest run lib/greeting.test.js
import { describe, it, expect } from 'vitest'
import { getGreeting } from './greeting.js'

describe('getGreeting — Asia/Kolkata, not the browser timezone', () => {
  it('12:17 IST is afternoon, even though it is 06:47 UTC (morning)', () => {
    expect(getGreeting(new Date('2026-12-09T06:47:00Z'))).toBe('Good Afternoon')
  })

  it('06:30 IST is morning', () => {
    expect(getGreeting(new Date('2026-12-09T01:00:00Z'))).toBe('Good Morning')
  })

  it('18:30 IST is evening', () => {
    expect(getGreeting(new Date('2026-12-09T13:00:00Z'))).toBe('Good Evening')
  })

  it('midnight IST is morning, noon IST is afternoon', () => {
    expect(getGreeting(new Date('2026-12-08T18:30:00Z'))).toBe('Good Morning')
    expect(getGreeting(new Date('2026-12-09T06:30:00Z'))).toBe('Good Afternoon')
  })
})
