import BrowserWindow from 'sketch-module-web-view'
import * as helpers from './lib/helpers'
import { setInterpolation } from './lib/color-interpolation'
import { findLayer, followSelection } from './lib/follow-selection'

const UI = require('sketch/ui') // eslint-disable-line import/no-unresolved
const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved

const options = {
  identifier: 'easing-gradient',
  title: 'Easing Gradient',
  // Sketch's panel spacing: 15 pt on every side, with the three menus still
  // exactly 112 pt wide
  width: 398,
  height: 297,
  alwaysOnTop: true,
  // The editor stays open while you work on the canvas, so its first click
  // shouldn't only focus it. The library replays that click as a plain click:
  // buttons work, but a drag or a menu still needs a second click.
  acceptsFirstMouse: true,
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
  const existing = BrowserWindow.fromId(options.identifier)
  if (existing) {
    // Already open: bring it to the front. Creating it again would reuse the
    // same window and add a second set of handlers.
    existing.show()
    return
  }
  if (!dom.getSelectedDocument()) {
    UI.message('🌈 ⚠️ Open a document first')
    return
  }

  const browserWindow = new BrowserWindow(options)
  const { webContents } = browserWindow
  useOwnTitleBar(browserWindow)

  // Show the window when the page has loaded
  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  // Once the page has loaded, show the selected gradient layer and follow
  // the selection from then on
  let edited = () => {}
  webContents.once('did-finish-load', () => {
    removeTitleBarInset(browserWindow)
    edited = followSelection(browserWindow, target => {
      webContents.executeJavaScript(
        target.id
          ? `setGradientParams(${JSON.stringify(
              target.params
            )}, ${JSON.stringify(target.id)})`
          : `showEmpty(${JSON.stringify(target.reason)})`
      )
    })
  })

  // Edits from the page carry the id of the layer they were made for, so a
  // late edit can't land on a layer selected since
  webContents.on('updateName', (params, layerId) => {
    const found = findLayer(layerId)
    if (!found) return
    const { layer, gradientFill } = found
    const nameWithOutParams = layer.name.split('🌈')[0].trim()
    layer.name = `${nameWithOutParams} 🌈${params}`
    // Keep Sketch's color mixing setting in step with the color space
    setInterpolation(gradientFill, params.split(';')[1])
    edited(layerId)
  })

  webContents.on('updateGradient', (stopsAsJSON, layerId) => {
    const found = findLayer(layerId)
    if (!found) return
    found.gradientFill.gradient.stops = JSON.parse(stopsAsJSON)
    edited(layerId)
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
