import * as helpers from './helpers'

const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved

// What the editor should show for the document's selection: the one layer
// with a gradient fill, or why there isn't one
export function findTarget(document) {
  const selection = document ? document.selectedLayers : null
  if (!selection || selection.length === 0) return { reason: 'none' }
  if (selection.length > 1) return { reason: 'multiple' }
  const layer = selection.layers[0]
  const gradientFill = helpers.getGradientFillMaybe(layer)
  if (!gradientFill) return { reason: 'noGradient' }
  return { layer, gradientFill }
}

// The layer and its gradient fill, looked up again for each edit so an edit
// can only reach the layer it was made for. With its document, which
// takes Sketch a while to find: look it up once and pass it along.
export function findLayer(layerId) {
  const document = dom.getSelectedDocument()
  const layer = document ? document.getLayerWithID(layerId) : null
  const gradientFill = helpers.getGradientFillMaybe(layer)
  return layer && gradientFill ? { layer, gradientFill, document } : null
}

// Keep the editor on the selection, like Sketch's inspector: show the
// selected gradient layer, and reload it when it changes outside the editor
// (a new selection, or its colors edited in Sketch). Polls, since a plugin
// can't safely listen for Sketch's selection changes from a window.
// The params without the gradient's shape, the last of them
function settingsOf(params) {
  return JSON.stringify(JSON.parse(params).slice(0, 5))
}

// onCheck runs on every check too, with the selected document, so the
// panel has one poll
export function followSelection(browserWindow, onCheck, onTarget) {
  let shown = null
  const check = () => {
    if (browserWindow.isDestroyed()) return
    const document = dom.getSelectedDocument()
    onCheck(document)
    if (browserWindow.isDestroyed()) return
    const target = findTarget(document)
    if (target.layer) {
      const params = helpers.getLayerParams(
        target.layer,
        target.gradientFill,
        document
      )
      if (!shown || shown.id !== target.layer.id || shown.params !== params) {
        // The same layer with the same colors and settings, as last shown or
        // edited: only its size or gradient direction changed
        const shapeOnly =
          shown &&
          shown.id === target.layer.id &&
          shown.params !== undefined &&
          settingsOf(shown.params) === settingsOf(params)
        shown = { id: target.layer.id, params }
        onTarget({
          id: target.layer.id,
          params,
          shape: shapeOnly ? JSON.parse(params)[5] : undefined,
        })
      }
    } else if (!shown || shown.reason !== target.reason) {
      shown = { reason: target.reason }
      onTarget({ reason: target.reason })
    }
    setTimeout(check, 250)
  }
  check()
  // The editor's own edits change the layer too: record them as seen. Takes
  // what findLayer found for the edit.
  return function edited(layerId, found) {
    if (shown && shown.id === layerId) {
      shown.params = helpers.getLayerParams(
        found.layer,
        found.gradientFill,
        found.document
      )
    }
  }
}
