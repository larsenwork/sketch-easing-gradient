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

/* globals NSApp, NSEdgeInsetsMake, NSFullSizeContentViewWindowMask,
   NSWindowTitleHidden, NSWindowCloseButton */

// Replace the macOS title bar with the page's own Sketch-style one: the page
// fills the whole window and the title and traffic lights are hidden. Done
// here rather than with the library's frame: false, which adds a toolbar
// that covers the top of the page.
function useOwnTitleBar(browserWindow) {
  const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
  const webView = browserWindow._webview // eslint-disable-line no-underscore-dangle
  panel.setStyleMask(panel.styleMask() | NSFullSizeContentViewWindowMask)
  panel.setTitlebarAppearsTransparent(true)
  panel.setTitleVisibility(NSWindowTitleHidden)
  // Hide the whole (transparent) title bar, traffic lights included. Left in
  // place, it would take the clicks meant for the page's close button.
  // Only hide it if it is the title bar container: hiding any other view
  // here, such as the window's frame on a macOS with another layout, would
  // blank the whole window.
  const closeButton = panel.standardWindowButton(NSWindowCloseButton)
  const titleBar = closeButton && closeButton.superview().superview()
  if (titleBar && String(titleBar.className()).includes('Titlebar')) {
    titleBar.setHidden(true)
  }
  // The full-size title bar keeps the content height and drops the title
  // bar's: restore the window's full size, then fit the page to it
  browserWindow.setSize(options.width, options.height)
  webView.setFrame(panel.contentView().bounds())
}

// Under a full-size title bar the page's scroll view insets the page by the
// title bar's height, even with the title bar hidden: turn that off. Its
// scroll view only exists once the page has loaded.
function removeTitleBarInset(browserWindow) {
  const scrollView = browserWindow._webview // eslint-disable-line no-underscore-dangle
    .mainFrame()
    .frameView()
    .documentView()
    .enclosingScrollView()
  if (!scrollView) return
  scrollView.setAutomaticallyAdjustsContentInsets(false)
  scrollView.setContentInsets(NSEdgeInsetsMake(0, 0, 0, 0))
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
    useOwnTitleBar(browserWindow)

    // Show the window when the page has loaded
    browserWindow.once('ready-to-show', () => {
      browserWindow.show()
    })

    closeOnBlur(browserWindow)

    // Send gradient parameters to the webview once it's loaded
    webContents.once('did-finish-load', () => {
      removeTitleBarInset(browserWindow)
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

    // The page's title bar: dragging it moves the window, and its button
    // closes it
    webContents.on('dragWindow', () => {
      const event = NSApp.currentEvent()
      if (event) {
        browserWindow._panel.performWindowDragWithEvent(event) // eslint-disable-line no-underscore-dangle
      }
    })
    webContents.on('closeWindow', () => {
      browserWindow.close()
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
