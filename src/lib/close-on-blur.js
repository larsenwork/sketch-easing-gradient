/* globals NSApp */

// Close the editor when you click elsewhere in Sketch, but keep it open while
// you're in another app.
//
// This only uses timers. An earlier version listened for macOS's app
// activation notifications, but a notification that reaches the plugin after
// its script has ended crashes Sketch.
export default function closeOnBlur(browserWindow) {
  // Sketch was inactive at some point since the editor last had focus
  let away = false

  const isOpen = () => !browserWindow.isDestroyed()
  const closeIfUnfocused = () => {
    if (isOpen() && !browserWindow.isFocused()) browserWindow.close()
  }

  // Coming back by clicking a document window leaves the editor open without
  // focus, still editing the layer it was opened on: close it then. Coming
  // back with Cmd-Tab gives the editor focus again, so it stays.
  const watchActivation = () => {
    if (!isOpen()) return
    if (!NSApp.isActive()) {
      away = true
    } else if (away) {
      away = false
      setTimeout(closeIfUnfocused, 100)
    }
    setTimeout(watchActivation, 250)
  }
  watchActivation()

  // After a blur, wait until it's clear where focus went. Another Sketch
  // window taking focus means you clicked elsewhere in Sketch: close. Sketch
  // turning inactive means you switched apps: keep the editor. macOS can take
  // a moment to report either, so keep checking for up to half a second.
  browserWindow.on('blur', () => {
    let waited = 0
    const check = () => {
      if (!isOpen() || browserWindow.isFocused()) return
      if (!NSApp.isActive()) {
        away = true
        return
      }
      const keyWindow = NSApp.keyWindow()
      waited += 50
      if (keyWindow || waited >= 500) {
        browserWindow.close()
      } else {
        setTimeout(check, 50)
      }
    }
    setTimeout(check, 50)
  })
}
