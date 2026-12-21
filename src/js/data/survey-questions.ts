/**
 * Survey question schema, form values, and validation.
 *
 * Every question `id` must also exist as a field name in the hidden
 * detection form in survey.html, or Netlify will drop that answer.
 *
 * Question options:
 *   when: [dependsOnId, ...values]   show only if one of the values is selected
 *   when: [dependsOnId, "!value"]    show if anything except "value" is selected
 */

export type QuestionType = 'radio' | 'select' | 'check' | 'scale' | 'text' | 'email' | 'input'

export type Question = {
  id: string
  type: QuestionType
  label: string
  opts?: string[]
  hint?: string
  required?: boolean
  optional?: boolean
  when?: [string, ...string[]]
  other?: boolean
  otherLabel?: string
  otherLast?: boolean
  exclusive?: string
  max?: number
  low?: string
  high?: string
  placeholder?: string
}

export type SurveySection = {
  name: string
  title: string
  lead: string
  qs: Question[]
}

export type SurveyValue = string | string[]
export type SurveyValues = Record<string, SurveyValue>
export type SurveyErrors = Record<string, string>

export const SECTIONS: SurveySection[] = [
  { name: 'Shopping habits', title: 'Your sweet habits', lead: 'Let’s start with how you like to enjoy Sweetery 27.', qs: [
    { id: 'purchased_before', type: 'radio', label: 'Have you purchased from Sweetery 27 before?', opts: ['Yes, several times', 'Yes, once', 'Not yet, but I’d love to', 'I’ve only followed along'] },
    { id: 'purchase_frequency', type: 'select', label: 'How often would you likely order desserts from us?', opts: ['Weekly', 'A couple of times a month', 'Monthly', 'Every few months', 'Only for special occasions'] },
    { id: 'order_method', type: 'select', label: 'How would you most like to place an order?', required: true, opts: ['Directly with Sweetery 27 (text, email, or phone)', 'In person at a market or pop-up', 'Through an online order form', 'Through an online store (browse, add to cart, and checkout)'] },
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
    { id: 'cake_types', type: 'check', label: 'What kinds of cake do you love most?', hint: 'Choose all that apply.', when: ['whole_interest', 'Whole cakes', 'Loaf cakes'], opts: ['Vanilla or classic', 'Chocolate', 'Lemon or citrus', 'Fruit-forward', 'Spiced (carrot, apple, pumpkin)', 'Coffee or tea flavored', 'Rich and decadent', 'Light and fluffy'], other: true },
    { id: 'individual_items', type: 'radio', label: 'Would you want to order individual items outside of curated collections?', opts: ['Yes, I’d love that', 'Maybe, for certain items', 'I prefer curated collections'] },
  ] },
  { name: 'Special orders', title: 'Special orders & catering', lead: 'For gatherings big and small. Availability would be limited.', qs: [
    { id: 'special_occasions', type: 'check', label: 'Which kinds of orders might you be interested in?', hint: 'Choose all that apply.', opts: ['Birthdays', 'Showers', 'Holidays', 'Office treats', 'Small events', 'None right now'], exclusive: 'None right now' },
    { id: 'catering_products', type: 'check', label: 'What would you most want for an event?', hint: 'Choose all that apply.', when: ['special_occasions', '!None right now'], opts: ['Dessert boxes', 'Mini desserts', 'Cupcakes', 'Cookies', 'Brownies and bars', 'Whole cakes', 'A mix of treats'] },
    { id: 'event_budget', type: 'select', label: 'What event dessert budget feels comfortable?', when: ['special_occasions', '!None right now'], opts: ['Under $50', '$50–$100', '$100–$200', '$200–$400', '$400 or more', 'It depends on the event'] },
    { id: 'advance_notice', type: 'select', label: 'How much advance notice do you prefer to give?', when: ['special_occasions', '!None right now'], opts: ['1 week', '2 weeks', '3–4 weeks', 'More than a month', 'It varies'] },
    { id: 'limited_booking', type: 'radio', label: 'Because we bake in small batches, special orders would have limited monthly availability. How do you feel about that?', when: ['special_occasions', '!None right now'], opts: ['Totally fine, I’d plan ahead', 'I’d want early notice when dates open', 'It would make ordering harder for me'] },
  ] },
  { name: 'Your favorites', title: 'Flavors & favorites', lead: 'Tell us what you’ve loved and what you’d like to try.', qs: [
    { id: 'favorite_products', type: 'check', label: 'Which Sweetery 27 desserts have been your favorites?', hint: 'Choose all that apply.', opts: ['Double Chocolate Cake', 'Brown Butter Vanilla Bean Cake', 'Banana Chocolate Cake', 'Lemon Pound Cake', 'Banana Bread', 'Snickerdoodle Cookies', 'Brown Butter Chocolate Chip Cookies', 'Triple Chocolate Chip Cookies', 'Brown Sugar Cinnamon Pop Tarts', 'Apple Cider Donut Loaf', 'Brown Butter Rice Krispy Treats', 'Almond Croissant Bars', 'I haven’t purchased yet'], other: true, otherLabel: 'Other (please specify)', otherLast: true, optional: true, exclusive: 'I haven’t purchased yet' },
    { id: 'dessert_ideas', type: 'text', label: 'What new desserts would you love to see us introduce?', optional: true, placeholder: 'Flavors, formats, nostalgic favorites…' },
    { id: 'order_motivators', type: 'check', label: 'What would motivate you to order?', hint: 'Choose up to three if you can.', opts: ['New flavors', 'Seasonal items', 'Limited-edition releases', 'Beautiful, gift-ready packaging', 'Quality ingredients', 'Easy ordering', 'Convenient pickup', 'Local delivery', 'Reminders before a drop closes', 'Treating myself'], max: 3 },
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

export const ALL = SECTIONS.flatMap((section) => section.qs)
export const LAST = SECTIONS.length - 1

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function initialValues(): SurveyValues {
  const values: SurveyValues = { 'bot-field': '' }
  ALL.forEach((q) => {
    values[q.id] = q.type === 'check' ? [] : ''
    if (q.other) values[`${q.id}_other`] = ''
  })
  return values
}

export function selectedValues(q: Question, values: SurveyValues): string[] {
  const value = values[q.id]
  if (q.type === 'check') return Array.isArray(value) ? value : []
  return typeof value === 'string' && value ? [value] : []
}

export function isVisible(q: Question, values: SurveyValues): boolean {
  if (!q.when) return true
  const [depId, ...conds] = q.when
  const dep = ALL.find((item) => item.id === depId)
  if (!dep || !isVisible(dep, values)) return false
  const picked = selectedValues(dep, values)
  if (!picked.length) return false
  const first = conds[0]
  if (first?.startsWith('!')) return !picked.includes(first.slice(1))
  return conds.some((cond) => picked.includes(cond))
}

function asText(value: SurveyValue | undefined): string {
  return typeof value === 'string' ? value : ''
}

export function serializeAnswer(q: Question, values: SurveyValues): string {
  if (!isVisible(q, values)) return ''
  if (q.type === 'check') {
    return selectedValues(q, values)
      .map((value) => {
        if (value !== '__other') return value
        const extra = asText(values[`${q.id}_other`]).trim()
        return 'Other: ' + (extra || 'unspecified')
      })
      .join('; ')
  }
  return asText(values[q.id]).trim()
}

export function validateSurvey(values: SurveyValues): SurveyErrors {
  const errors: SurveyErrors = {}

  ALL.forEach((q) => {
    if (!isVisible(q, values)) return

    if (q.required) {
      const empty = q.type === 'check'
        ? selectedValues(q, values).length === 0
        : !asText(values[q.id]).trim()
      if (empty) errors[q.id] = 'Please choose an option to continue.'
    }

    if (q.type === 'email') {
      const email = asText(values[q.id]).trim()
      if (email && !EMAIL_RE.test(email)) {
        errors[q.id] = 'That email doesn’t look quite right. Fix it or leave it blank.'
      }
    }

    if (q.max && selectedValues(q, values).length > q.max) {
      errors[q.id] = `Please choose up to ${q.max}.`
    }

    if (q.other && selectedValues(q, values).includes('__other')) {
      if (!asText(values[`${q.id}_other`]).trim()) {
        errors[`${q.id}_other`] = 'Please tell us a little more.'
      }
    }
  })

  return errors
}

export function stepFieldNames(stepIndex: number, values: SurveyValues): string[] {
  const section = SECTIONS[stepIndex]
  if (!section) return []
  return section.qs.flatMap((q) => {
    if (!isVisible(q, values)) return []
    return q.other ? [q.id, `${q.id}_other`] : [q.id]
  })
}
