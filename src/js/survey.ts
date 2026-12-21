/**
 * Survey page controller.
 *
 * Renders the multi-step survey, keeps answers in a values object, shows/hides
 * follow-up questions, and posts the answers to Netlify Forms (form name: "survey").
 *
 * Every question `id` must also exist as a field name in the hidden
 * detection form in survey.html, or Netlify will drop that answer.
 */

import {
  ALL,
  LAST,
  SECTIONS,
  initialValues,
  isVisible,
  serializeAnswer,
  stepFieldNames,
  validateSurvey,
  type Question,
  type SurveyErrors,
  type SurveyValues,
} from './data/survey-questions'

const FORM_NAME = 'survey'
const SUBMIT_URL = '/survey.html'

const $ = (s: string) => document.querySelector(s)
const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

let values: SurveyValues = initialValues()
let current = 0
let done = false
const attempted = new Set<number>()

function asElement(value: Element | null): HTMLElement | null {
  return value instanceof HTMLElement ? value : null
}

function fieldValue(el: Element | null): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    return el.value
  }
  return ''
}

/* ---------- Rendering ---------- */

function optionHTML(q: Question, value: string | number, label: string | number, isCheck: boolean) {
  return `<label class="opt${isCheck ? ' cb' : ''}"><input type="${isCheck ? 'checkbox' : 'radio'}" name="${q.id}" value="${esc(value)}"><span class="mark"></span><span>${label}</span></label>`
}

function questionHTML(q: Question) {
  const tag = q.optional ? '<span class="opt-tag">Optional</span>' : ''
  const grouped = q.type === 'radio' || q.type === 'check' || q.type === 'scale'
  const opts = q.opts || []
  let h = `<div class="q" data-id="${q.id}"${q.when ? ' hidden' : ''}>`

  h += grouped
    ? `<fieldset><legend>${q.label}${tag}</legend>`
    : `<label class="t" for="f_${q.id}">${q.label}${tag}</label>`
  if (q.hint) h += `<div class="hint">${q.hint}</div>`

  if (q.type === 'radio' || q.type === 'check') {
    const isCheck = q.type === 'check'
    const main = q.otherLast ? opts.slice(0, -1) : opts
    const last = q.otherLast ? opts.slice(-1) : []
    h += '<div class="opts">'
    h += main.map((o) => optionHTML(q, o, o, isCheck)).join('')
    if (q.other) h += optionHTML(q, '__other', q.otherLabel || 'Something else', true)
    h += last.map((o) => optionHTML(q, o, o, isCheck)).join('')
    h += '</div>'
    if (q.other) {
      h += `<input type="text" id="o_${q.id}" name="${q.id}_other" placeholder="Please tell us more" hidden aria-label="Something else" maxlength="120">`
      h += `<div class="err" data-err="${q.id}_other" role="alert" hidden></div>`
    }
  } else if (q.type === 'scale') {
    h += '<div class="scale">' + [1, 2, 3, 4, 5].map((n) => optionHTML(q, n, n, false)).join('') + '</div>'
    h += `<div class="scale-labels"><span>${q.low}</span><span>${q.high}</span></div>`
  } else if (q.type === 'select') {
    h += `<select id="f_${q.id}" name="${q.id}"><option value="">Choose one…</option>${opts.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`
  } else if (q.type === 'text') {
    h += `<textarea id="f_${q.id}" name="${q.id}" maxlength="800" placeholder="${esc(q.placeholder || '')}"></textarea>`
  } else {
    const email = q.type === 'email'
    h += `<input type="${email ? 'email' : 'text'}" id="f_${q.id}" name="${q.id}" maxlength="120" placeholder="${esc(q.placeholder || '')}"${email ? ' autocomplete="email" inputmode="email"' : ''}>`
  }

  if (grouped) h += '</fieldset>'
  return h + `<div class="err" data-err="${q.id}" role="alert" hidden></div></div>`
}

function renderSteps() {
  const steps = asElement($('#steps'))
  if (!steps) return
  steps.innerHTML = SECTIONS.map((s, i) => {
    const isLast = i === LAST
    return `<section class="survey-card step" data-step="${i}"${i ? ' hidden' : ''} aria-labelledby="h${i}">
      <h2 id="h${i}">${s.title}</h2>
      <p class="survey-lead">${s.lead}</p>
      ${s.qs.map(questionHTML).join('')}
      ${isLast ? '<div class="survey-submit-err" id="submitErr" role="alert" hidden></div>' : ''}
      <div class="survey-nav">
        ${i ? '<button type="button" class="btn-ghost" data-back>Back</button>' : '<span></span>'}
        <button type="${isLast ? 'submit' : 'button'}" class="btn-dark"${isLast ? ' id="submitBtn"' : ' data-next'}>${isLast ? 'Send my answers' : 'Continue'}</button>
      </div>
    </section>`
  }).join('')
}

/* ---------- Form state ---------- */

const qEl = (id: string) => asElement(document.querySelector(`.q[data-id="${id}"]`))
const checkedValues = (id: string) => {
  const el = qEl(id)
  if (!el) return []
  return [...el.querySelectorAll<HTMLInputElement>('input:checked')].map((i) => i.value)
}

function syncValues() {
  const next = initialValues()
  next['bot-field'] = fieldValue($('[name="bot-field"]'))
  ALL.forEach((q) => {
    const el = qEl(q.id)
    if (q.type === 'check') next[q.id] = checkedValues(q.id)
    else if (q.type === 'radio' || q.type === 'scale') next[q.id] = checkedValues(q.id)[0] || ''
    else next[q.id] = fieldValue(el?.querySelector('select,textarea,input') ?? null)
    if (q.other) next[`${q.id}_other`] = fieldValue($('#o_' + q.id))
  })
  values = next
  return values
}

function updateVisibility() {
  ALL.forEach((q) => {
    if (!q.when) return
    const el = qEl(q.id)
    if (!el) return
    const show = isVisible(q, values)
    if (show && el.hidden) { el.hidden = false; el.classList.add('reveal') }
    if (!show && !el.hidden) { el.hidden = true; el.classList.remove('reveal') }
  })
  ALL.forEach((q) => {
    if (!q.other) return
    const other = asElement($('#o_' + q.id))
    if (!other) return
    const selected = values[q.id]
    const show = isVisible(q, values) && Array.isArray(selected) && selected.includes('__other')
    other.hidden = !show
    if (!show) other.removeAttribute('aria-invalid')
  })
}

function fieldControl(name: string) {
  if (name.endsWith('_other')) return asElement($('#o_' + name.replace(/_other$/, '')))
  const q = ALL.find((item) => item.id === name)
  if (!q) return null
  if (q.type === 'radio' || q.type === 'check' || q.type === 'scale') return null
  return qEl(q.id)?.querySelector('select,textarea,input') ?? null
}

function showErrors(step: number, errors: SurveyErrors) {
  stepFieldNames(step, values).forEach((name) => {
    const err = asElement(document.querySelector(`[data-err="${name}"]`))
    const message = errors[name] || ''
    if (err) {
      err.textContent = message
      err.hidden = !message
    }
    const control = fieldControl(name)
    if (control) control.setAttribute('aria-invalid', message ? 'true' : 'false')
  })
}

function validateStep(step: number) {
  syncValues()
  updateVisibility()
  const errors = validateSurvey(values)
  const names = stepFieldNames(step, values)
  const stepErrors = Object.fromEntries(names.filter((name) => errors[name]).map((name) => [name, errors[name]]))
  if (attempted.has(step)) showErrors(step, errors)
  const firstInvalid = names.find((name) => stepErrors[name])
  if (firstInvalid) {
    const el = qEl(firstInvalid.replace(/_other$/, ''))
    el?.scrollIntoView({ block: 'center' })
    return false
  }
  return true
}

function tryAdvance() {
  attempted.add(current)
  if (!validateStep(current)) return false
  showStep(current + 1)
  return true
}

/* ---------- Conditional questions and exclusive choices ---------- */

function applyExclusive(target: HTMLInputElement) {
  const q = ALL.find((item) => item.id === target.name)
  if (!q?.exclusive || target.type !== 'checkbox') return
  const group = [...document.querySelectorAll<HTMLInputElement>(`input[name="${target.name}"]`)]
  const exclusive = group.find((input) => input.value === q.exclusive)
  if (!exclusive) return
  if (target === exclusive && target.checked) group.forEach((input) => { if (input !== exclusive) input.checked = false })
  else if (target.checked) exclusive.checked = false
}

function onFieldEvent(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return
  if (event.type === 'change' && target instanceof HTMLInputElement && target.type === 'checkbox') applyExclusive(target)
  syncValues()
  updateVisibility()
  if (attempted.has(current)) showErrors(current, validateSurvey(values))
}

document.addEventListener('change', onFieldEvent)
document.addEventListener('input', onFieldEvent)

/* ---------- Navigation ---------- */

function showStep(n: number, scroll = true) {
  current = n
  document.querySelectorAll<HTMLElement>('.step').forEach((s, i) => { s.hidden = i !== n })
  const label = asElement($('#pLabel'))
  const name = asElement($('#pName'))
  const bar = asElement($('#pBar'))
  const section = SECTIONS[n]
  if (label) label.textContent = `Section ${n + 1} of ${SECTIONS.length}`
  if (name && section) name.textContent = section.name
  if (bar) bar.style.width = ((n + 1) / SECTIONS.length) * 100 + '%'
  if (scroll) {
    const hero = asElement($('.survey-hero'))
    window.scrollTo({ top: hero ? hero.offsetHeight : 0, behavior: 'smooth' })
  }
}

document.addEventListener('click', (e) => {
  const target = e.target
  if (!(target instanceof Element)) return
  if (target.closest('[data-next]')) tryAdvance()
  if (target.closest('[data-back]')) showStep(current - 1)
})

/* ---------- Submit to Netlify Forms ---------- */

const surveyForm = $('#surveyForm')
if (surveyForm instanceof HTMLFormElement) {
  surveyForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    // Pressing Enter in a text box on an earlier step should advance, not submit
    if (current < LAST) { tryAdvance(); return }
    attempted.add(current)
    if (done || !validateStep(current)) return

    const btn = $('#submitBtn')
    const err = asElement($('#submitErr'))
    if (!(btn instanceof HTMLButtonElement) || !err) return
    err.hidden = true

    const data: Record<string, string> = {
      'form-name': FORM_NAME,
      'bot-field': typeof values['bot-field'] === 'string' ? values['bot-field'] : '',
      submitted_at: new Date().toISOString(),
    }
    ALL.forEach((q) => { data[q.id] = serializeAnswer(q, values) })

    btn.disabled = true
    btn.textContent = 'Sending…'
    try {
      const res = await fetch(SUBMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString(),
      })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      done = true
      document.querySelectorAll<HTMLElement>('.step, #progress, #foot').forEach((x) => { x.hidden = true })
      const thanks = asElement($('#thanks'))
      if (thanks) {
        thanks.hidden = false
        thanks.focus()
      }
      window.scrollTo({ top: 0 })
    } catch (error) {
      console.error('survey submit failed', error)
      err.textContent = 'We couldn’t save your answers just now. Please try again in a moment.'
      err.hidden = false
      btn.disabled = false
      btn.textContent = 'Send my answers'
    }
  })
}

renderSteps()
syncValues()
updateVisibility()
showStep(0, false)
