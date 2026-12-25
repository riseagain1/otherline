'use strict'

// The address on the original ticket already carries the full public script.
// Copy that exact text here so the two ways to play cannot diverge.
for (const ticket of document.querySelectorAll('.ticket')) {
  const button = ticket.querySelector('[data-copy]')
  const field = ticket.querySelector('textarea')
  const status = ticket.querySelector('.status')
  const english = ticket.closest('section').lang === 'en'
  const prompt = new URL(ticket.querySelector('.answer').href).searchParams.get('q')
  if (!prompt) continue
  button.hidden = false
  button.addEventListener('click', async () => {
    field.hidden = true
    status.textContent = ''
    try {
      await navigator.clipboard.writeText(prompt)
      status.textContent = english ? 'Copied. Paste into a new chat to begin.' : '剧本已复制。粘贴到新对话里，发送就能接听。'
    } catch {
      field.value = prompt
      field.hidden = false
      field.focus()
      field.select()
      status.textContent = english ? 'Copy the selected text manually.' : '请手动复制下方选中的完整剧本。'
    }
  })
}

function language() {
  const english = location.hash === '#english'
  document.documentElement.lang = english ? 'en' : 'zh-Hans'
  document.title = english ? 'OTHERLINE Classic · Return ticket' : '异时来电 · 经典双程票 / OTHERLINE Classic'
}
language()
window.addEventListener('hashchange', language)
