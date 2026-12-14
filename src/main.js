import BrowserWindow from 'sketch-module-web-view'
import * as helpers from './lib/helpers'
import { setInterpolation } from './lib/color-interpolation'
import closeOnBlur from './lib/close-on-blur'

const UI = require('sketch/ui') // eslint-disable-line import/no-unresolved
const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved

const options = {
  identifier: 'easing-gradient',
  title: 'Easing Gradient',
  width: 400,
  height: 300,
  alwaysOnTop: true,
}

export function onEaseGradient() {
  const document = dom.getSelectedDocument()
  const selectedLayer = document
    ? helpers.getSelectedLayerMaybe(document.selectedLayers)
    : null
  const gradientFill = helpers.getGradientFillMaybe(selectedLayer)

  if (!selectedLayer) {
    UI.message('🌈 ⚠️ Please select a layer')
  } else if (!gradientFill) {
    UI.message(
      '🌈 ⚠️ Please check: layer has at least one enabled gradient fill'
    )
  } else if (BrowserWindow.fromId(options.identifier)) {
    // The editor is already open. Creating it again would reuse the same
    // window and add a second set of handlers, so one edit could change two
    // layers: bring the open one to the front instead.
    BrowserWindow.fromId(options.identifier).show()
  } else {
    const browserWindow = new BrowserWindow(options)
    const { webContents } = browserWindow

    // Show the window when the page has loaded
    browserWindow.once('ready-to-show', () => {
      browserWindow.show()
    })

    closeOnBlur(browserWindow)

    // Send gradient parameters to the webview once it's loaded
    webContents.once('did-finish-load', () => {
      const params = helpers.getLayerParams(selectedLayer, gradientFill)
      webContents.executeJavaScript(
        `setGradientParams(${JSON.stringify(params)})`
      )
    })

    // Handler to update name of gradient layer
    webContents.on('updateName', params => {
      const nameWithOutParams = selectedLayer.name.split('🌈')[0].trim()
      selectedLayer.name = `${nameWithOutParams} 🌈${params}`
      // Keep Sketch's color mixing setting in step with the color space
      setInterpolation(gradientFill, params.split(';')[1])
    })

    // Handler to update gradient of gradient layer
    webContents.on('updateGradient', stopsAsJSON => {
      gradientFill.gradient.stops = JSON.parse(stopsAsJSON)
    })

    // Handler to open url
    webContents.on('openUrl', url => {
      helpers.openUrl(url)
    })

    // Handler to show message
    webContents.on('showMessage', msg => {
      UI.message(`🌈 ${msg}`)
    })
    // Load the html template
    browserWindow.loadURL(require('../resources/index.html')) // eslint-disable-line global-require
  }
}

export function onDemo() {
  helpers.openUrl(
    'https://github.com/artlambi/sketch-easing-gradient/blob/master/docs/easing-gradient-demo.sketch?raw=true'
  )
}

export function onGitHub() {
  helpers.openUrl('https://github.com/artlambi/sketch-easing-gradient/issues')
}

export function onLarsenwork() {
  helpers.openUrl('https://larsenwork.com/easing-gradients')
}

export function onPostcss() {
  helpers.openUrl('https://github.com/larsenwork/postcss-easing-gradients/')
}
