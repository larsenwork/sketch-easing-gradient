import { easeMap } from './ease-map.js'

// The easing as CSS writes it, for the easing field: its name, and the
// numbers it stands for. Rounded as the layer name and the CSS are.
const rounded = number => +number.toFixed(2)
// .42 rather than 0.42, as CSS lets you write it, so the four fit
const short = number => String(rounded(number)).replace(/^(-?)0\./, '$1.')

const keywords = ['ease', 'ease-in', 'ease-out', 'ease-in-out']

export function easingText(state) {
  const { timingFunction, timingFunctionAdvanced, gradient } = state
  if (timingFunction === 'steps') {
    const count = Number(gradient.steps.number)
    return { name: 'steps', numbers: `${count}`, css: `steps(${count})` }
  }
  const { ease1, ease2 } = gradient
  const numbers = [ease1.x, ease1.y, ease2.x, ease2.y].map(short).join(', ')
  if (timingFunction === 'linear') {
    return { name: 'linear', numbers, css: 'linear' }
  }
  // Only the ease-in and ease-out presets have types: one left over from
  // them doesn't apply to plain ease
  const typed = timingFunction.includes('ease-') && timingFunctionAdvanced
  if (keywords.includes(timingFunction) && !typed) {
    return { name: timingFunction, numbers, css: timingFunction }
  }
  return { name: 'cubic-bezier', numbers, css: `cubic-bezier(${numbers})` }
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
// The range of the Steps slider
export const minSteps = 2
export const maxSteps = 25

// Reads an easing typed or pasted into the easing field: a CSS keyword,
// cubic-bezier(), steps(), or just the four numbers. Returns what to set,
// or null if it isn't one. The handles stay in the editor's square, as a
// drag keeps them.
export function parseTiming(text) {
  const value = text.trim().toLowerCase()
  if (value === 'linear') return { timingFunction: 'linear' }
  if (keywords.includes(value)) return { timingFunction: value }

  const steps = value.match(/^steps\(\s*(\d+)\s*(?:,\s*[a-z-]+\s*)?\)$/)
  if (steps) {
    return {
      timingFunction: 'steps',
      steps: clamp(parseInt(steps[1], 10), minSteps, maxSteps),
    }
  }

  const bezier = value.match(/^(?:cubic-bezier\((.*)\)|([^()]*))$/)
  const parts = (bezier[1] !== undefined ? bezier[1] : bezier[2])
    .split(/\s*,\s*|\s+/)
    .filter(Boolean)
  const numbers = parts.map(Number)
  if (numbers.length !== 4 || numbers.some(Number.isNaN)) return null
  const [x1, y1, x2, y2] = numbers.map(n => clamp(n, 0, 1))
  const { linear } = easeMap
  if (
    x1 === linear.x1 &&
    y1 === linear.y1 &&
    x2 === linear.x2 &&
    y2 === linear.y2
  ) {
    return { timingFunction: 'linear' }
  }
  return { timingFunction: 'cubic-bezier', params: { x1, y1, x2, y2 } }
}
