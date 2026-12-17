import test from 'node:test'
import assert from 'node:assert/strict'
import { fadeCss } from '../resources/components/helpers/code.js'

const stops = [
  { position: 0, color: [0, 0, 0, 1] },
  { position: 0.5, color: [0, 0, 0, 0.25] },
  { position: 1, color: [0, 0, 0, 0] },
]

test('fadeCss writes the alpha of each stop as a mask', () => {
  const out = fadeCss({ stops, shape: { type: 'Linear', from: { x: 0.5, y: 0 }, to: { x: 0.5, y: 1 }, width: 100, height: 100 } })
  assert.equal(
    out,
    'mask-image: linear-gradient(\n  180deg,\n  rgb(0 0 0 / 1) 0%,\n  rgb(0 0 0 / 0.25) 50%,\n  rgb(0 0 0 / 0) 100%\n);'
  )
})

test('fadeCss writes a radial Fade as a radial mask', () => {
  const out = fadeCss({
    stops,
    shape: { type: 'Radial', from: { x: 0.5, y: 0.5 }, to: { x: 0.5, y: 1 }, width: 200, height: 200 },
  })
  assert.equal(
    out,
    'mask-image: radial-gradient(\n  circle 100px at 50% 50%,\n  rgb(0 0 0 / 1) 0%,\n  rgb(0 0 0 / 0.25) 50%,\n  rgb(0 0 0 / 0) 100%\n);'
  )
})

test('fadeCss writes an angular Fade as a conic mask', () => {
  const out = fadeCss({ stops, shape: { type: 'Angular' } })
  assert.match(out, /^mask-image: conic-gradient\(\n  from 90deg at 50% 50%,/)
})
