// The plugin keeps a gradient's settings at the end of its layer's name,
// as easing;color space;stops, such as "Sky ease-in-out;oklch;15", or
// easing;color space for steps, such as "Sky steps(5, skip-none);hsl".
// Names from earlier versions put a rainbow before them, as in
// "Sky 🌈ease-in-out;oklch;15": those still read, and lose the rainbow
// the next time the plugin writes the name.
const LEGACY_MARK = '🌈'

const settingsAtEnd = /(?:^|\s)((?:linear|ease(?:-in-out|-in|-out)?|cubic-bezier\([^)]*\)|steps\([^)]*\))\s*;\s*[a-z]+(?:\s*;\s*\d+)?)\s*$/

// The name without its settings, and the settings, or null when it has none
export function splitLayerName(name) {
  const mark = name.indexOf(LEGACY_MARK)
  if (mark !== -1) {
    return {
      base: name.slice(0, mark).trim(),
      settings: name.slice(mark + LEGACY_MARK.length).trim(),
    }
  }
  const match = name.match(settingsAtEnd)
  if (!match) return { base: name.trim(), settings: null }
  return {
    base: name.slice(0, match.index).trim(),
    settings: match[1],
  }
}

export function layerName(name, settings) {
  const { base } = splitLayerName(name)
  return base ? `${base} ${settings}` : settings
}
