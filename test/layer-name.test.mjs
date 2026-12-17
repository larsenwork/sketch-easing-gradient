import test from 'node:test'
import assert from 'node:assert/strict'
import { parseLayerName, layerName } from '../src/lib/layer-name.js'

const parse = (base, gradient, fade, blur) => ({ base, gradient, fade, blur })

test('parseLayerName reads each group of the name', () => {
  const cases = [
    [
      'Sky ease-in-out;lrgb;15',
      parse('Sky', 'ease-in-out;lrgb;15', null, null),
    ],
    [
      'Sky ease-in-out;lrgb;15 fade:ease-in;15 blur:ease-out;15',
      parse('Sky', 'ease-in-out;lrgb;15', 'ease-in;15', 'ease-out;15'),
    ],
    [
      'Sky fade:cubic-bezier(0.42, 0, 1, 1);15',
      parse('Sky', null, 'cubic-bezier(0.42, 0, 1, 1);15', null),
    ],
    [
      'Sky ease-in;oklch;15 blur:steps(5, skip-none)',
      parse('Sky', 'ease-in;oklch;15', null, 'steps(5, skip-none)'),
    ],
    [
      'Sky steps(4, skip-none);hsl',
      parse('Sky', 'steps(4, skip-none);hsl', null, null),
    ],
    ['Sky 🌈ease-in;hsl;9', parse('Sky', 'ease-in;hsl;9', null, null)],
    // A rainbow that isn't before the gradient's settings is the layer's own
    ['🌈 Hero', parse('🌈 Hero', null, null, null)],
    ['🌈 Hero fade:ease-in;15', parse('🌈 Hero', null, 'ease-in;15', null)],
    ['fade:ease-in;15', parse('', null, 'ease-in;15', null)],
    ['Sky', parse('Sky', null, null, null)],
    ['My fade: notes', parse('My fade: notes', null, null, null)],
    // Groups out of order aren't the plugin's
    [
      'Sky blur:linear;15 fade:ease;15',
      parse('Sky blur:linear;15', null, 'ease;15', null),
    ],
  ]
  cases.forEach(([name, expected]) => {
    assert.deepEqual(parseLayerName(name), expected, name)
  })
})

test('layerName writes one group and keeps the others', () => {
  assert.equal(
    layerName('Sky ease-in;lrgb;15', 'fade', 'ease-out;15'),
    'Sky ease-in;lrgb;15 fade:ease-out;15'
  )
  assert.equal(
    layerName(
      'Sky ease-in;lrgb;15 fade:ease-out;15 blur:linear;15',
      'gradient',
      'ease;hsl;9'
    ),
    'Sky ease;hsl;9 fade:ease-out;15 blur:linear;15'
  )
  assert.equal(
    layerName('Sky blur:linear;15', 'fade', 'ease-in;15'),
    'Sky fade:ease-in;15 blur:linear;15'
  )
  assert.equal(
    layerName('Sky 🌈ease-in;hsl;9', 'fade', 'linear;15'),
    'Sky ease-in;hsl;9 fade:linear;15'
  )
  assert.equal(
    layerName('🌈 Hero fade:ease-in;15', 'fade', 'ease-out;15'),
    '🌈 Hero fade:ease-out;15'
  )
  assert.equal(layerName('', 'gradient', 'ease;lrgb;15'), 'ease;lrgb;15')
  assert.equal(
    layerName('Sky', 'blur', 'steps(5, skip-none)'),
    'Sky blur:steps(5, skip-none)'
  )
})
