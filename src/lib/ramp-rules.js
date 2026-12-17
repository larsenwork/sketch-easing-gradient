// The rules for reading a layer's ramps that don't call Sketch, kept free
// of its API (and of imports) so they can be tested on their own.

// The ramps the panel edits, in the order of its tabs
export const RAMPS = ['gradient', 'fade', 'blur']

// The Layer Blur's ramp: its gradient while the blur is progressive, else
// null. A blur keeps its gradient when it's made uniform again, so having
// one doesn't make it progressive. Sketch versions without progressive
// blurs have no such property, so their blurs read as uniform. The poll
// and each edit go by this, so an edit to a blur that's uniform since is
// dropped.
export function blurRamp(blur) {
  return blur && blur.progressive === true ? blur.gradient || null : null
}

// One ramp read with read(), or fallback if Sketch fails to read it (as it
// can on a layer mid-change), so the layer's other ramps still load. The
// poll passes what it read last time, so a failed read isn't taken for the
// ramp being removed. To tell a failed read from a ramp that's gone, pass
// READ_FAILED: undefined wouldn't do, as it gives the default, null.
export const READ_FAILED = Symbol('read failed')
export function readRamp(read, fallback = null) {
  try {
    return read()
  } catch (error) {
    return fallback
  }
}

// A ramp's params without the gradient's shape, the sixth of them
function settingsOf(params) {
  if (!params) return null
  const array = JSON.parse(params)
  array.splice(5, 1)
  return JSON.stringify(array)
}

// The ramps whose colors or settings differ between two loads of a layer
// (see layerRamps): a ramp added or removed, or a Layer Blur made uniform
// or progressive, counts. A ramp whose shape alone changed doesn't.
export function changedRamps(before, after) {
  return RAMPS.filter(
    ramp =>
      settingsOf(before.ramps[ramp]) !== settingsOf(after.ramps[ramp]) ||
      (ramp === 'blur' && !!before.blurUniform !== !!after.blurUniform)
  )
}
