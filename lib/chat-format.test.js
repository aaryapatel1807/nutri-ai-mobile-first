// Chat-format tests — the coach's markdown rendering. Run with:
// npx vitest run lib/chat-format.test.js
import { describe, it, expect } from 'vitest'
import { formatMessage, escapeHtml } from './chat-format.js'

describe('formatMessage — markdown tables render as real tables', () => {
  const tableReply = [
    'Here is your plan:',
    '| Food | Portion | Calories |',
    '|---|---|---|',
    '| Dal Makhani | 1 bowl | 320 |',
    '| Jeera Rice | 1 bowl | 205 |',
    'Eat well!',
  ].join('\n')

  it('renders a pipe table as a <table> with header + rows, no raw pipes', () => {
    const html = formatMessage(tableReply)
    expect(html).toContain('<table')
    expect(html).toContain('<th')
    expect(html).toContain('Dal Makhani')
    expect(html).toContain('320')
    expect(html).not.toContain('| Food | Portion | Calories |')
    expect(html).not.toContain('|---|---|---|')
    expect(html).toContain('Eat well!')
  })

  it('bold inside a table cell still renders', () => {
    const html = formatMessage('| Food | Calories |\n|---|---|\n| **Dal** | 320 |')
    expect(html).toContain('<strong')
    expect(html).toContain('Dal')
  })

  it('a lone pipe line with no separator row keeps its pipes (not a table)', () => {
    const html = formatMessage('Note: use | as a separator here')
    expect(html).not.toContain('<table')
    expect(html).toContain('|')
  })

  it('a table without body rows still renders its header', () => {
    const html = formatMessage('| Food | Calories |\n|---|---|')
    expect(html).toContain('<table')
    expect(html).toContain('Food')
  })
})

describe('formatMessage — existing rendering is unchanged', () => {
  it('bold renders as <strong> with the theme token', () => {
    const html = formatMessage("Hey! I'm **NutriBot**, your Nutrition Expert.")
    expect(html).toContain('<strong style="color:var(--text-primary);font-weight:700">NutriBot</strong>')
  })

  it('a plain welcome name (no markdown-bold) renders as-is', () => {
    const html = formatMessage("Hey! I'm NutriBot, your Nutrition Expert.")
    expect(html).toContain("Hey! I&#39;m NutriBot, your Nutrition Expert.")
    expect(html).not.toContain('<strong')
  })

  it('bullets and line breaks still render', () => {
    const html = formatMessage('- Eat dal\n- Drink water')
    expect(html).toContain('Eat dal')
    expect(html).toContain('Drink water')
    expect(html).toContain('<br/>')
  })

  it('HTML in model output is escaped, never injected', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(formatMessage('<img src=x onerror=alert(1)>')).not.toContain('<img')
  })
})
