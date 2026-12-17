// Sketch's own 17 pt icons for the Gradient, Fade and Layer Blur tabs, as
// SVG: its img-circle-gradient-linear-17, img-circle-fade-17 and
// img-blur-17 assets, converted from the vector data in Sketch's asset
// catalog (drawn into a PDF, whose paths became these shapes). Where the
// catalog clips a 2 pt stroke to the circle it follows, only the inner
// half shows, so here that is a 1 pt ring half a point inside. They paint
// with currentColor, so they follow the tab's text color. Checked against
// the catalog's own renders at 4x: they differ by antialiasing only.

export default {
  gradient:
    '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 17 17"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor"/><path d="M4.25 12.5H13" stroke="currentColor" stroke-opacity="0.2"/><path d="M3 10.5H14" stroke="currentColor" stroke-opacity="0.4"/><path d="M2.5 8.5H14.5" stroke="currentColor" stroke-opacity="0.6"/><path d="M3 6.5H14" stroke="currentColor" stroke-opacity="0.8"/><path d="M4 4.5H13" stroke="currentColor" stroke-opacity="1"/></svg>',
  fade:
    '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 17 17"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-opacity="0.25"/><circle cx="8.5" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-opacity="0.5"/><circle cx="8.5" cy="8.5" r="2" fill="none" stroke="currentColor" stroke-opacity="0.7"/><circle cx="8.5" cy="8.5" r=".5" fill="currentColor"/></svg>',
  blur:
    '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 17 17"><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="12" cy="8.5" r="1" fill="currentColor"/><circle cx="5" cy="8.5" r="1" fill="currentColor"/><circle cx="8.5" cy="5" r="1" fill="currentColor"/><circle cx="8.5" cy="2.5" r="0.5" fill="currentColor"/><circle cx="8.5" cy="14.5" r="0.5" fill="currentColor"/><circle cx="2.5" cy="8.5" r="0.5" fill="currentColor"/><circle cx="14.5" cy="8.5" r="0.5" fill="currentColor"/><circle cx="5" cy="5" r="1" fill="currentColor"/><circle cx="12" cy="5" r="1" fill="currentColor"/><circle cx="8.5" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
}
