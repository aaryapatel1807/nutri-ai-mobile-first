// Chat message formatting — extracted from app/chatbot/page.jsx so the
// markdown rendering is unit-tested in lib/chat-format.test.js.
//
// Two coach bugs lived here:
//   * LLM replies with markdown pipe tables rendered as raw text
//     ("| Food | Portion | Calories |...") — formatMessage had bold,
//     italic, code, headings and lists, but no table handling.
//   * The welcome name was markdown-bold (**NutriBot**); it once rendered
//     blank in the live greeting. The name is now plain text in the
//     welcome message itself (see welcomeMessage), and the formatter
//     still handles **bold** everywhere else.
export function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Span-level replacements (bold / italic / inline code), shared by
// normal lines and table cells.
const formatInline = (s) => s
  .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-primary);font-weight:700">$1</strong>')
  .replace(/\*(.*?)\*/g, '<em style="color:var(--text-faint)">$1</em>')
  .replace(/`(.*?)`/g, '<code style="background:var(--border);padding:2px 6px;border-radius:4px;font-family:monospace;font-size:0.85em;color:#15B2CF">$1</code>')

// Block-level replacements (headings / lists) — line-anchored, so they
// apply per line exactly as the old whole-string regexes did.
const formatBlockLine = (line) => line
  .replace(/^### (.*)/, '<div style="color:var(--text-primary);font-weight:700;font-size:1rem;margin:12px 0 6px;font-family:Clash Display,sans-serif">$1</div>')
  .replace(/^## (.*)/, '<div style="color:var(--text-primary);font-weight:800;font-size:1.1rem;margin:14px 0 8px;font-family:Clash Display,sans-serif">$1</div>')
  .replace(/^# (.*)/, '<div style="font-size:1.2rem;font-weight:800;margin:16px 0 10px;font-family:Clash Display,sans-serif;background:linear-gradient(135deg,#15B2CF,#4FD3ED);-webkit-background-clip:text;-webkit-text-fill-color:transparent">$1</div>')
  .replace(/^- (.*)/, '<div style="display:flex;gap:8px;margin:4px 0"><span style="color:#15B2CF;margin-top:2px">▸</span><span>$1</span></div>')
  .replace(/^\d+\. (.*)/, '<div style="display:flex;gap:8px;margin:4px 0"><span style="color:#7B61FF;min-width:16px;margin-top:2px">•</span><span>$1</span></div>')

const isTableRow = (line) => {
  const t = line.trim()
  return t.startsWith('|') && t.slice(1).includes('|')
}

const isTableSeparator = (line) => {
  const cells = line.trim().split('|').map((c) => c.trim()).filter(Boolean)
  return cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c))
}

const splitRowCells = (line) =>
  line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

const TABLE_STYLE = 'border-collapse:collapse;width:100%;margin:10px 0;font-size:0.88rem'
const TH_STYLE = 'border:1px solid var(--border);padding:6px 8px;text-align:left;background:var(--border);color:var(--text-primary);font-weight:700'
const TD_STYLE = 'border:1px solid var(--border);padding:6px 8px;text-align:left;color:var(--text-primary)'

const formatTableBlock = (lines) => {
  const [headerLine, , ...bodyLines] = lines
  const header = splitRowCells(headerLine)
  const rows = bodyLines.map(splitRowCells)
  const head = `<thead><tr>${header.map((c) => `<th style="${TH_STYLE}">${formatInline(c)}</th>`).join('')}</tr></thead>`
  const body = rows.length
    ? `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td style="${TD_STYLE}">${formatInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
    : ''
  return `<table style="${TABLE_STYLE}">${head}${body}</table>`
}

export function formatMessage(text) {
  // Escape HTML entities BEFORE the markdown replacements below. The
  // model's output is rendered via dangerouslySetInnerHTML, and LLM text
  // is attacker-steerable (prompt injection through message/history).
  // Escaping first means the only HTML in the final string is the markup
  // WE generate.
  const lines = escapeHtml(text).split('\n')
  const parts = []
  let i = 0
  while (i < lines.length) {
    // A markdown table is a header row + a |---|---| separator row +
    // body rows. Render it as a real <table>; a lone pipe line with no
    // separator is ordinary text and keeps its pipes.
    if (isTableRow(lines[i]) && isTableSeparator(lines[i + 1] || '')) {
      const block = [lines[i], lines[i + 1]]
      let j = i + 2
      while (j < lines.length && isTableRow(lines[j])) { block.push(lines[j]); j += 1 }
      parts.push(formatTableBlock(block))
      i = j
      continue
    }
    parts.push(formatBlockLine(formatInline(lines[i])))
    i += 1
  }
  return parts.join('<br/>')
}
