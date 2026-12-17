// Stands in for the plugin bridge in tests: keeps each call, for a test to
// read, instead of sending it to Sketch
export const calls = []
globalThis.pluginCalls = calls
export default function pluginCall(...args) {
  calls.push(args)
}
