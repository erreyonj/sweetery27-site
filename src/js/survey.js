/**
 * Survey page controller.
 *
 * Renders the multi-step survey, shows/hides follow-up questions, and posts the
 * answers to Netlify Forms (form name: "survey").
 *
 * Every question `id` below must also exist as a field name in the hidden
 * detection form in survey.html, or Netlify will drop that answer.
 *
 * Question options:
 *   when: [dependsOnId, ...values]   show only if one of the values is selected
 *   when: [dependsOnId, "!value"]    show if anything except "value" is selected
 */

const FORM_NAME = 'survey'
const SUBMIT_URL = '/survey.html'

const SECTIONS = [
  { name: 'Shopping habits', title: 'Your sweet habits', lead: 'Let’s start with how you like to enjoy Sweetery 27.', qs: [
    { id: 'purchased_before', type: 'radio', label: 'Have you purchased from Sweetery 27 before?', opts: ['Yes, several times', 'Yes, once', 'Not yet, but I’d love to', 'I’ve only followed along'] },
    { id: 'purchase_frequency', type: 'select', label: 'How often would you likely order desserts from us?', opts: ['Weekly', 'A couple of times a month', 'Monthly', 'Every few months', 'Only for special occasions'] },
    { id: 'order_method', type: 'select', label: 'How would you most like to place an order?', opts: ['Directly with Sweetery 27 (text, email, or phone)', 'In person at a market or pop-up', 'Through an online order form', 'Through an online store (browse, add to cart, and checkout)'] },
  ] },
  { name: 'Monthly drops', title: 'Monthly dessert drops', lead: 'A small release of desserts each month, offered by preorder.', qs: [
    { id: 'drops_interest', type: 'radio', label: 'How interested are you in monthly dessert releases?', opts: ['Very interested', 'Somewhat interested', 'Not sure yet', 'Not for me'] },
    { id: 'drops_format', type: 'radio', label: 'How would you prefer to shop a monthly drop?', when: ['drops_interest', '!Not for me'], opts: ['A fully curated six-piece collection', 'Individual items I choose myself', 'Build-your-own box', 'A combination of these'] },
    { id: 'min_order_comfort', type: 'radio', label: 'Would a minimum order requirement work for you?', hint: 'Some small-batch releases need a minimum to make baking worthwhile.', when: ['drops_interest', '!Not for me'], opts: ['Yes, that’s fine', 'It depends on the minimum', 'I’d prefer no minimum'] },
    { id: 'spend_range', type: 'select', label: 'What range feels comfortable for a typical drop order?', when: ['drops_interest', '!Not for me'], opts: ['Under $20', '$20–$30', '$30–$40', '$40–$50', '$50–$75', '$75 or more'] },
    { id: 'six_piece_likelihood', type: 'scale', label: 'How likely would you be to purchase a six-piece collection priced between $30 and $40?', when: ['drops_interest', '!Not for me'], low: 'Not likely', high: 'Very likely' },
  ] },
  { name: 'Whole desserts', title: 'Whole desserts', lead: 'Something to bring home and share, or keep for yourself.', qs: [
    { id: 'whole_interest', type: 'check', label: 'Which whole desserts interest you?', hint: 'Choose all that apply.', opts: ['Whole cakes', 'Loaf cakes', 'Dessert bars and brownies', 'Cookie boxes', 'Specialty dessert collections'] },
    { id: 'cake_types', type: 'check', label: 'What kinds of cake do you love most?', hint: 'Choose all that apply.', when: ['whole_interest', 'Whole cakes', 'Whole loaf cakes', 'Pound cakes'], opts: ['Vanilla or classic', 'Chocolate', 'Lemon or citrus', 'Fruit-forward', 'Spiced (carrot, apple, pumpkin)', 'Coffee or tea flavored', 'Rich and decadent', 'Light and fluffy'], other: true },
    { id: 'individual_items', type: 'radio', label: 'Would you want to order individual items outside of curated collections?', opts: ['Yes, I’d love that', 'Maybe, for certain items', 'I prefer curated collections'] },
  ] },
  { name: 'Special orders', title: 'Special orders & catering', lead: 'For gatherings big and small. Availability would be limited.', qs: [
    { id: 'special_occasions', type: 'check', label: 'Which kinds of orders might you be interested in?', hint: 'Choose all that apply.', opts: ['Birthdays', 'Showers', 'Holidays', 'Office treats', 'Small events', 'None right now'] },
    { id: 'catering_products', type: 'check', label: 'What would you most want for an event?', hint: 'Choose all that apply.', when: ['special_occasions', '!None right now'], opts: ['Dessert boxes', 'Mini desserts', 'Cupcakes', 'Cookies', 'Brownies and bars', 'Whole cakes', 'A mix of treats'] },
    { id: 'event_budget', type: 'select', label: 'What event dessert budget feels comfortable?', when: ['special_occasions', '!None right now'], opts: ['Under $50', '$50–$100', '$100–$200', '$200–$400', '$400 or more', 'It depends on the event'] },
    { id: 'advance_notice', type: 'select', label: 'How much advance notice do you prefer to give?', when: ['special_occasions', '!None right now'], opts: ['1 week', '2 weeks', '3–4 weeks', 'More than a month', 'It varies'] },
    { id: 'limited_booking', type: 'radio', label: 'Because we bake in small batches, special orders would have limited monthly availability. How do you feel about that?', when: ['special_occasions', '!None right now'], opts: ['Totally fine, I’d plan ahead', 'I’d want early notice when dates open', 'It would make ordering harder for me'] },
  ] },
  { name: 'Your favorites', title: 'Flavors & favorites', lead: 'Tell us what you’ve loved and what you’d like to try.', qs: [
    { id: 'favorite_products', type: 'check', label: 'Which Sweetery 27 desserts have been your favorites?', hint: 'Choose all that apply.', opts: ['Double Chocolate Cake', 'Brown Butter Vanilla Bean Cake', 'Banana Chocolate Cake', 'Lemon Pound Cake', 'Banana Bread', 'Snickerdoodle Cookies', 'Brown Butter Chocolate Chip Cookies', 'Triple Chocolate Chip Cookies', 'Brown Sugar Cinnamon Pop Tarts', 'Apple Cider Donut Loaf', 'Brown Butter Rice Krispy Treats', 'Almond Croissant Bars', 'I haven’t purchased yet'], other: true, otherLabel: 'Other (please specify)', otherLast: true, optional: true },
    { id: 'dessert_ideas', type: 'text', label: 'What new desserts would you love to see us introduce?', optional: true, placeholder: 'Flavors, formats, nostalgic favorites…' },
    { id: 'order_motivators', type: 'check', label: 'What would motivate you to order?', hint: 'Choose up to three if you can.', opts: ['New flavors', 'Seasonal items', 'Limited-edition releases', 'Beautiful, gift-ready packaging', 'Quality ingredients', 'Easy ordering', 'Convenient pickup', 'Local delivery', 'Reminders before a drop closes', 'Treating myself'] },
  ] },
  { name: 'Pickup & delivery', title: 'Pickup & delivery', lead: 'Helping us understand what would be easy for you.', qs: [
    { id: 'location', type: 'input', label: 'What’s your city or ZIP code?', optional: true, placeholder: 'City or ZIP' },
    { id: 'travel_distance', type: 'select', label: 'How far would you travel for pickup?', opts: ['Up to 5 miles', 'Up to 10 miles', 'Up to 20 miles', 'Up to 30 miles', 'Farther for a special order', 'I’d prefer not to travel'] },
    { id: 'pickup_arrangement', type: 'select', label: 'Which pickup arrangement sounds best?', opts: ['Scheduled pickup window', 'Pickup at a central location', 'Porch pickup', 'Pickup at a market or pop-up', 'I’d rather have delivery'] },
    { id: 'pickup_times', type: 'check', label: 'When is pickup easiest for you?', hint: 'Choose all that apply.', opts: ['Weekday mornings', 'Weekday afternoons', 'Weekday evenings', 'Saturday morning', 'Saturday afternoon', 'Sunday'] },
    { id: 'delivery_interest', type: 'radio', label: 'Would you be interested in local delivery?', opts: ['Yes', 'Maybe', 'No, pickup is better'] },
    { id: 'delivery_fee', type: 'select', label: 'What delivery fee would feel comfortable?', when: ['delivery_interest', '!No, pickup is better'], opts: ['I’d only want free delivery', 'Up to $5', 'Up to $10', 'Up to $15', 'It depends on distance and order size'] },
  ] },
  { name: 'Stay connected', title: 'Staying connected', lead: 'Last step. Would you like to hear what’s next?', qs: [
    { id: 'announcements', type: 'radio', label: 'Would you like to hear about future releases?', opts: ['Yes, please', 'Maybe later', 'No, thank you'] },
    { id: 'email', type: 'email', label: 'Email address', optional: true, when: ['announcements', 'Yes, please', 'Maybe later'], placeholder: 'you@example.com' },
    { id: 'instagram', type: 'input', label: 'Instagram handle', optional: true, when: ['announcements', 'Yes, please', 'Maybe later'], placeholder: '@yourhandle' },
    { id: 'final_comments', type: 'text', label: 'Anything else you’d like us to know?', optional: true, placeholder: 'We read every note.' },
  ] },
]

const $ = (s) => document.querySelector(s)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ALL = SECTIONS.flatMap((s) => s.qs)
const LAST = SECTIONS.length - 1

/* ---------- Rendering ---------- */

function optionHTML(q, value, label, isCheck) {
  return `<label class="opt${isCheck ? ' cb' : ''}"><input type="${isCheck ? 'checkbox' : 'radio'}" name="${q.id}" value="${esc(value)}"><span class="mark"></span><span>${label}</span></label>`
}

function questionHTML(q) {
  const tag = q.optional ? '<span class="opt-tag">Optional</span>' : ''
  const grouped = ['radio', 'check', 'scale'].includes(q.type)
  let h = `<div class="q" data-id="${q.id}"${q.when ? ' hidden' : ''}>`

  h += grouped
    ? `<fieldset><legend>${q.label}${tag}</legend>`
    : `<label class="t" for="f_${q.id}">${q.label}${tag}</label>`
  if (q.hint) h += `<div class="hint">${q.hint}</div>`

  if (q.type === 'radio' || q.type === 'check') {
    const isCheck = q.type === 'check'
    const main = q.otherLast ? q.opts.slice(0, -1) : q.opts
    const last = q.otherLast ? q.opts.slice(-1) : []
    h += '<div class="opts">'
    h += main.map((o) => optionHTML(q, o, o, isCheck)).join('')
    if (q.other) h += optionHTML(q, '__other', q.otherLabel || 'Something else', true)
    h += last.map((o) => optionHTML(q, o, o, isCheck)).join('')
    h += '</div>'
    if (q.other) h += `<input type="text" id="o_${q.id}" placeholder="Please tell us more" hidden aria-label="Something else" maxlength="120">`
  } else if (q.type === 'scale') {
    h += '<div class="scale">' + [1, 2, 3, 4, 5].map((n) => optionHTML(q, n, n, false)).join('') + '</div>'
    h += `<div class="scale-labels"><span>${q.low}</span><span>${q.high}</span></div>`
  } else if (q.type === 'select') {
    h += `<select id="f_${q.id}" name="${q.id}"><option value="">Choose one…</option>${q.opts.map((o) => `<option>${o}</option>`).join('')}</select>`
  } else if (q.type === 'text') {
    h += `<textarea id="f_${q.id}" name="${q.id}" maxlength="800" placeholder="${q.placeholder || ''}"></textarea>`
  } else {
    const email = q.type === 'email'
    h += `<input type="${email ? 'email' : 'text'}" id="f_${q.id}" name="${q.id}" maxlength="120" placeholder="${q.placeholder || ''}"${email ? ' autocomplete="email" inputmode="email"' : ''}>`
  }

  if (grouped) h += '</fieldset>'
  return h + '<div class="err" role="alert" hidden></div></div>'
}

function renderSteps() {
  $('#steps').innerHTML = SECTIONS.map((s, i) => {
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

/* ---------- Reading answers ---------- */

const qEl = (id) => document.querySelector(`.q[data-id="${id}"]`)
const checkedValues = (id) => [...qEl(id).querySelectorAll('input:checked')].map((i) => i.value)

function readValue(q) {
  const el = qEl(q.id)
  if (el.hidden) return ''
  if (q.type === 'check') {
    return checkedValues(q.id)
      .map((v) => (v === '__other' ? 'Other: ' + (($('#o_' + q.id).value || '').trim() || 'unspecified') : v))
      .join('; ')
  }
  if (q.type === 'radio' || q.type === 'scale') return checkedValues(q.id)[0] || ''
  return el.querySelector('select,textarea,input').value.trim()
}

function selectedFor(id) {
  const q = ALL.find((x) => x.id === id)
  const el = qEl(id)
  if (el.hidden) return []
  if (q.type === 'select') return [el.querySelector('select').value].filter(Boolean)
  return checkedValues(id)
}

/* ---------- Conditional questions ---------- */

function updateVisibility() {
  // Two passes so a question that depends on a just-revealed question settles
  for (let pass = 0; pass < 2; pass++) {
    ALL.forEach((q) => {
      if (!q.when) return
      const [dep, ...conds] = q.when
      const picked = selectedFor(dep)
      const show = conds[0].startsWith('!')
        ? picked.length > 0 && !picked.includes(conds[0].slice(1))
        : conds.some((c) => picked.includes(c))
      const el = qEl(q.id)
      if (show && el.hidden) { el.hidden = false; el.classList.add('reveal') }
      if (!show && !el.hidden) { el.hidden = true; el.classList.remove('reveal') }
    })
  }
  ALL.forEach((q) => {
    if (q.other) $('#o_' + q.id).hidden = !checkedValues(q.id).includes('__other')
  })
}

// "None of these" / "I haven't purchased yet" clears the other boxes, and vice versa
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.matches('input[type=checkbox]')) {
    const group = [...document.querySelectorAll(`input[name="${t.name}"]`)]
    const none = group.find((i) => /^(None|I haven)/.test(i.value))
    if (none) {
      if (t === none && t.checked) group.forEach((i) => { if (i !== none) i.checked = false })
      else if (t.checked) none.checked = false
    }
  }
  if (t.matches('input, select')) updateVisibility()
})

/* ---------- Navigation ---------- */

let current = 0

function showStep(n, scroll = true) {
  current = n
  document.querySelectorAll('.step').forEach((s, i) => { s.hidden = i !== n })
  $('#pLabel').textContent = `Section ${n + 1} of ${SECTIONS.length}`
  $('#pName').textContent = SECTIONS[n].name
  $('#pBar').style.width = ((n + 1) / SECTIONS.length) * 100 + '%'
  if (scroll) {
    const hero = $('.survey-hero')
    window.scrollTo({ top: hero ? hero.offsetHeight : 0, behavior: 'smooth' })
  }
}

function validate() {
  const q = ALL.find((x) => x.type === 'email')
  const el = qEl(q.id)
  const err = el.querySelector('.err')
  err.hidden = true
  const v = readValue(q)
  if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    err.textContent = 'That email doesn’t look quite right. Fix it or leave it blank.'
    err.hidden = false
    el.scrollIntoView({ block: 'center' })
    return false
  }
  return true
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-next]') && validate()) showStep(current + 1)
  if (e.target.closest('[data-back]')) showStep(current - 1)
})

/* ---------- Submit to Netlify Forms ---------- */

let done = false

$('#surveyForm').addEventListener('submit', async (e) => {
  e.preventDefault()
  // Pressing Enter in a text box on an earlier step should advance, not submit
  if (current < LAST) { if (validate()) showStep(current + 1); return }
  if (done || !validate()) return

  const btn = $('#submitBtn')
  const err = $('#submitErr')
  err.hidden = true

  const data = {
    'form-name': FORM_NAME,
    'bot-field': ($('[name="bot-field"]') || {}).value || '',
    submitted_at: new Date().toISOString(),
  }
  ALL.forEach((q) => { data[q.id] = readValue(q) })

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
    document.querySelectorAll('.step, #progress, #foot').forEach((x) => { x.hidden = true })
    const thanks = $('#thanks')
    thanks.hidden = false
    window.scrollTo({ top: 0 })
    thanks.focus()
  } catch (error) {
    console.error('survey submit failed', error)
    err.textContent = 'We couldn’t save your answers just now. Please try again in a moment.'
    err.hidden = false
    btn.disabled = false
    btn.textContent = 'Send my answers'
  }
})

renderSteps()
updateVisibility()
showStep(0, false)