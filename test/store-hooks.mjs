// Lets the page's store load under Node as webpack builds it: its imports
// leave out ".js", and easing-coordinates is read from its ES module, whose
// default export webpack uses (its CommonJS build has none). The plugin
// bridge only exists in Sketch's web view, so it is swapped for a stub that
// records each call. Import this before the store.
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const stub = new URL('./plugin-call-stub.mjs', import.meta.url).href
const easingCoordinates = new URL(
  '../node_modules/easing-coordinates/dist/index.js',
  import.meta.url
).href

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'sketch-module-web-view/client') {
      return { url: stub, shortCircuit: true }
    }
    if (specifier === 'easing-coordinates') {
      return { url: easingCoordinates, shortCircuit: true }
    }
    if (specifier.startsWith('.') && context.parentURL) {
      const path = fileURLToPath(new URL(specifier, context.parentURL))
      if (!existsSync(path) && existsSync(`${path}.js`)) {
        return next(`${specifier}.js`, context)
      }
    }
    return next(specifier, context)
  },
})
