import ObjCClass from 'cocoascript-class'
// Not public API: package.json pins cocoascript-class to 0.1.2 for it
import { CFunc } from 'cocoascript-class/lib/runtime'
import BrowserWindow from 'sketch-module-web-view'
import * as helpers from './lib/helpers'
import { setInterpolation } from './lib/color-interpolation'
import { findLayer, followSelection } from './lib/follow-selection'
import { layerName } from './lib/layer-name'
import showPopupMenu from './lib/popup-menu'
import showCopyMenu from './lib/copy-menu'

const UI = require('sketch/ui') // eslint-disable-line import/no-unresolved
const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved
const Settings = require('sketch/settings') // eslint-disable-line import/no-unresolved

const options = {
  identifier: 'easing-gradient',
  title: 'Easing Gradient',
  // As wide as Sketch's panels, such as Border Settings. The page sets the
  // height to fit what the chosen tab shows; this is the Curve tab's, with
  // the Gradient, Fade and Blur tabs in the header.
  width: 247,
  height: 445,
  // The editor stays open while you work on the canvas, so its first click
  // shouldn't only focus it. The library replays that click as a plain click:
  // buttons work, but a drag or a menu still needs a second click.
  acceptsFirstMouse: true,
}

/* globals __mocha__, NSApp, NSColor, NSMakeRect, NSDocument, NSEvent, NSMakePoint, NSPanel, NSView, NSWindowAbove, NSWindowBelow, NSViewWidthSizable,
   NSViewHeightSizable */

// The window is a Sketch panel, built the way Sketch builds its own
// (MSPanel and InspectorPanelBackgroundView): no title bar and a clear
// background, the system shadow on, and the content clipped to 18 pt
// continuous corners. macOS then draws the same shadow, and the page's own
// header replaces the title bar. Like Sketch, ask for a utility window,
// which without a title bar AppKit makes a plain borderless one.
const NSWindowStyleMaskUtilityWindow = 1 << 4

// A method written in JS returns an object, not a BOOL, which AppKit can
// read as NO. Methods that must return YES borrow the implementation of
// -[NSDocument isEntireFileLoaded], which Apple documents as returning YES.
const classGetInstanceMethod = CFunc(
  'class_getInstanceMethod',
  [{ type: '#' }, { type: ':' }],
  { type: '^{objc_method=}' }
)
const methodGetImplementation = CFunc(
  'method_getImplementation',
  [{ type: '^{objc_method=}' }],
  { type: '^?' }
)
const classAddMethod = CFunc(
  'class_addMethod',
  [{ type: '#' }, { type: ':' }, { type: '^?' }, { type: '*' }],
  { type: 'c' }
)
function returnYes(cls, selector) {
  const yes = methodGetImplementation(
    classGetInstanceMethod(NSDocument, 'isEntireFileLoaded')
  )
  classAddMethod(cls, selector, yes, 'c@:')
}

// A window with no title bar can't become the key window (take keyboard
// focus) unless its class says it can, as Sketch's MSPanel does
let SketchPanel
function sketchPanelClass() {
  if (!SketchPanel) {
    SketchPanel = ObjCClass({
      classname: 'EasingGradientPanel',
      superclass: NSPanel,
    })
    returnYes(SketchPanel, 'canBecomeKeyWindow')
  }
  return SketchPanel
}

// The panel's background, as Sketch's InspectorPanelBackgroundView paints
// it: a layer in Sketch's panel color, set again when the appearance
// changes. The page draws none, and where a clear window draws nothing,
// clicks go through it to the window below.
let PanelBackground
function panelBackgroundClass() {
  if (!PanelBackground) {
    PanelBackground = ObjCClass({
      classname: 'EasingGradientPanelBackground',
      superclass: NSView,
      updateLayer() {
        // Sketch's own color for its inspector and panels: white, or #181818
        // in dark mode
        const color =
          NSColor.colorNamed('clr-inspector-background') ||
          NSColor.windowBackgroundColor()
        this.layer().setBackgroundColor(color.CGColor())
      },
    })
    returnYes(PanelBackground, 'wantsUpdateLayer')
  }
  return PanelBackground
}

// Close the editor on Cmd-W. Without a title bar's close button, the Close
// menu item is disabled for the window. Sketch's panels handle the key
// themselves, and a key monitor is how a plugin can.
const NSEventMaskKeyDown = 1 << 10
const NSEventModifierFlagCommand = 1 << 20
// Shift, Control, Option and Command: not Caps Lock, which can be on
const modifierKeys = (1 << 17) | (1 << 18) | (1 << 19) | (1 << 20)
// The W key's key code. A layout that types no Latin letter there, such as
// Russian, still closes on it, as macOS menus fall back to the US layout.
const kVK_ANSI_W = 13 // eslint-disable-line camelcase
function isW(event) {
  // Lowercased: with Caps Lock on, the character is "W"
  const key = String(event.charactersIgnoringModifiers()).toLowerCase()
  if (/^[a-z]$/.test(key)) return key === 'w'
  return event.keyCode() === kVK_ANSI_W
}
function closeOnCommandW(browserWindow) {
  const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
  const monitor = NSEvent.addLocalMonitorForEventsMatchingMask_handler(
    NSEventMaskKeyDown,
    // A block that takes the event and returns it, or nil to swallow it
    __mocha__.createBlock_function('@24@?0@"NSEvent"8', event => {
      const window = event.window()
      const modifiers = event.modifierFlags() & modifierKeys
      if (
        window &&
        window.isEqual(panel) &&
        modifiers === NSEventModifierFlagCommand &&
        isW(event)
      ) {
        browserWindow.destroy()
        return null
      }
      return event
    })
  )
  browserWindow.on('closed', () => NSEvent.removeMonitor(monitor))
}

function useSketchPanelWindow(browserWindow) {
  const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
  const webView = browserWindow._webview // eslint-disable-line no-underscore-dangle
  panel.setStyleMask(NSWindowStyleMaskUtilityWindow)
  panel.setOpaque(false)
  panel.setBackgroundColor(NSColor.clearColor())
  panel.setHasShadow(true)
  // Dropping the title bar keeps the content size: set the window's size
  browserWindow.setSize(options.width, options.height)

  const content = panel.contentView()
  content.setWantsLayer(true)
  const background = panelBackgroundClass()
    .alloc()
    .initWithFrame(content.bounds())
  background.setAutoresizingMask(NSViewWidthSizable | NSViewHeightSizable)
  content.addSubview_positioned_relativeTo(background, NSWindowBelow, webView)
  // kCACornerCurveContinuous, by value: the plugin bridge doesn't know it
  content.layer().setCornerCurve('continuous')
  content.layer().setCornerRadius(18)
  content.layer().setMasksToBounds(true)
  webView.setFrame(content.bounds())
  // The shadow follows the window's shape: recompute it for the corners
  panel.invalidateShadow()
}

// Moved to another document's window, the panel keeps its place on screen.
// If that's off the window, as on another display, center it on the window.
function keepOnWindow(panel, window) {
  const p = panel.frame()
  const w = window.frame()
  const overlaps =
    p.origin.x < w.origin.x + w.size.width &&
    p.origin.x + p.size.width > w.origin.x &&
    p.origin.y < w.origin.y + w.size.height &&
    p.origin.y + p.size.height > w.origin.y
  if (!overlaps) {
    panel.setFrameOrigin(
      NSMakePoint(
        w.origin.x + (w.size.width - p.size.width) / 2,
        w.origin.y + (w.size.height - p.size.height) / 2
      )
    )
  }
}

// The panel sits on the selected document's window, as Sketch's own panels
// do: a child window, at the normal level. It stays above that document
// and moves with it, and a window opened in front, such as the document
// browser, covers it. A floating panel would stay above every window.
// Returns the check, which runs with the selection's, since the editor
// follows the selected document: it takes that document.
function followDocumentWindow(browserWindow) {
  const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
  // A closed panel leaves the window it sat on, which would keep it
  browserWindow.on('closed', () => {
    const parent = panel.parentWindow()
    if (parent) parent.removeChildWindow(panel)
  })
  const check = (document = dom.getSelectedDocument()) => {
    if (browserWindow.isDestroyed()) return
    const window = document && document.sketchObject.windowForSheet()
    if (!window) {
      // The last document closed: the panel has nothing left to edit.
      // Destroyed, since close() does nothing for a window without a title
      // bar's close button: the panel would stay, and so would its poll.
      if (dom.getDocuments().length === 0) browserWindow.destroy()
      return
    }
    const parent = panel.parentWindow()
    // Off the canvas, as in the Assets view, the document has no canvas
    // view, and Sketch's own panels go away: hide the panel until the
    // canvas is back
    if (!document.sketchObject.contentDrawView()) {
      if (parent) parent.removeChildWindow(panel)
      if (panel.isVisible()) panel.orderOut(null)
      return
    }
    if (parent && parent.isEqual(window)) return
    // A new document, or the one it sat on closed and took the panel along
    if (parent) parent.removeChildWindow(panel)
    keepOnWindow(panel, window)
    window.addChildWindow_ordered(panel, NSWindowAbove)
    if (!panel.isVisible()) panel.orderFront(null)
  }
  check()
  return check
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
    UI.message('⚠️ Open a document first')
    return
  }

  const browserWindow = new BrowserWindow({
    ...options,
    panelClass: sketchPanelClass(),
  })
  const { webContents } = browserWindow
  useSketchPanelWindow(browserWindow)
  closeOnCommandW(browserWindow)

  // Show the window when the page has loaded, on its document's window
  let followWindow = () => {}
  let dragging = false
  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
    const check = followDocumentWindow(browserWindow)
    // Not while the panel is dragged: it's off its document's window then
    followWindow = document => {
      if (!dragging) check(document)
    }
  })

  // Tell the page when the panel is the active window, or stops being it
  browserWindow.on('focus', () => {
    if (browserWindow.isDestroyed()) return
    webContents.executeJavaScript(
      'window.setPanelActive && setPanelActive(true)'
    )
  })
  browserWindow.on('blur', () => {
    // Closing resigns key too: the page is going away then
    if (browserWindow.isDestroyed()) return
    webContents.executeJavaScript(
      'window.setPanelActive && setPanelActive(false)'
    )
  })

  // Once the page has loaded, show the selected layer and follow the
  // selection from then on. The page opens on the tab last clicked in this
  // Sketch session, if the layer has that ramp.
  let edited = () => {}
  webContents.once('did-finish-load', () => {
    const lastRamp = Settings.sessionVariable('lastRamp')
    if (lastRamp) {
      webContents.executeJavaScript(
        `window.setLastRamp && setLastRamp(${JSON.stringify(lastRamp)})`
      )
    }
    edited = followSelection(
      browserWindow,
      document => followWindow(document),
      target => {
        let script = `showEmpty(${JSON.stringify(target.reason)})`
        if (target.shapes) {
          script = `setRampShapes(${JSON.stringify(target.shapes)})`
        } else if (target.id) {
          const rampsAsJSON = JSON.stringify({
            ramps: target.ramps,
            blurUniform: target.blurUniform,
            changed: target.changed,
          })
          script = `setLayer(${JSON.stringify(rampsAsJSON)}, ${JSON.stringify(
            target.id
          )})`
        }
        webContents.executeJavaScript(script)
      }
    )
  })

  // An edit from the page: one ramp's stops, with the settings the layer's
  // name keeps for it, or null. One message, since the page waits for each
  // and each costs a lookup of the layer: a drag sends one per mouse move.
  // It carries the id of the layer it was made for, so a late edit can't
  // land on a layer selected since.
  webContents.on('updateLayer', (editAsJSON, layerId) => {
    const { ramp, settings, stops } = JSON.parse(editAsJSON)
    const found = findLayer(layerId, ramp)
    if (!found) return
    const { layer } = found
    if (settings) {
      const name = layerName(layer.name, ramp, settings)
      if (name !== layer.name) layer.name = name
      // Keep Sketch's color mixing setting in step with the color space
      if (ramp === 'gradient') {
        setInterpolation(found.fill, settings.split(';')[1])
      }
    }
    found.gradient.stops = stops
    edited(layerId, found, ramp)
  })

  // The tab last clicked, for the next layer and the next time the editor
  // opens
  webContents.on('rememberRamp', ramp => {
    Settings.setSessionVariable('lastRamp', ramp)
  })

  // The pickers: native menus, as in Sketch's own panels. The page hears
  // when the menu closes, with what was picked or null, so the picker
  // stops looking pressed.
  webContents.on('showPopupMenu', menu => {
    const value = showPopupMenu(browserWindow, menu)
    webContents.executeJavaScript(
      `popupMenuClosed(${JSON.stringify(menu.id)}, ${JSON.stringify(value)})`
    )
  })

  // The copy menu: the gradient as code for the platform you pick
  webContents.on('showCopyMenu', menu => {
    const picked = showCopyMenu(browserWindow, menu)
    if (picked) UI.message(`${picked.copied || picked.title} copied`)
  })

  // The page's title bar: dragging it moves the window, and its button
  // closes it
  // The panel grows and shrinks from its top edge, as Sketch's do, so the
  // tabs stay under the pointer. The library's setSize keeps the bottom.
  webContents.on('setHeight', height => {
    const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
    const frame = panel.frame()
    if (height > 0 && height !== frame.size.height) {
      const top = frame.origin.y + frame.size.height
      panel.setFrame_display(
        NSMakeRect(frame.origin.x, top - height, frame.size.width, height),
        true
      )
      panel.invalidateShadow()
    }
  })

  // Dragged, the panel leaves its document's window until the button is up.
  // macOS moves a child window late, every other mouse move, and now and
  // then back where it was, so it jitters, as Sketch's own panels do. On its
  // own, it follows the pointer.
  webContents.on('dragWindow', () => {
    const event = NSApp.currentEvent()
    if (!event) return
    const panel = browserWindow._panel // eslint-disable-line no-underscore-dangle
    const parent = panel.parentWindow()
    if (parent) parent.removeChildWindow(panel)
    dragging = true
    // The window server moves the window: this returns at once
    panel.performWindowDragWithEvent(event)
    const reattach = () => {
      if (browserWindow.isDestroyed()) return
      if (NSEvent.pressedMouseButtons() & 1) {
        setTimeout(reattach, 50)
        return
      }
      dragging = false
      // Where it was dropped, even off the window, as before
      if (parent && parent.isVisible() && !panel.parentWindow()) {
        parent.addChildWindow_ordered(panel, NSWindowAbove)
      }
    }
    reattach()
  })
  webContents.on('closeWindow', () => {
    // close() does nothing for a window without a title bar's close button
    browserWindow.destroy()
  })

  // Handler to show message
  webContents.on('showMessage', msg => {
    UI.message(msg)
  })
  // Load the html template
  browserWindow.loadURL(require('../resources/index.html')) // eslint-disable-line global-require
}

export function onDocs() {
  helpers.openUrl('https://github.com/artlambi/sketch-easing-gradient#readme')
}

export function onIssues() {
  helpers.openUrl('https://github.com/artlambi/sketch-easing-gradient/issues')
}
