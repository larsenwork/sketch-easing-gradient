# Plugin menu for the fork

## Why

Plugins › Easing Gradient still carried the original plugin's links. The menu
should open the panel and point people at this fork for help.

## Menu

```
Edit Easing Gradient        ⌥⌘G
──────────────────────────────
Documentation               → https://github.com/artlambi/sketch-easing-gradient#readme
Report an Issue             → https://github.com/artlambi/sketch-easing-gradient/issues
```

- **Edit Easing Gradient** keeps its name, shortcut and `easing-gradient`
  identifier.
- **Online Docs and Editor** becomes **Documentation** and opens the fork's
  README. The README still links Larsen's Easing Gradients page.
- **Ideas and Issues** becomes **Report an Issue**.
- **PostCSS Plugin** goes: the panel already copies PostCSS, and the project
  has not changed since 2022. The README still links it.
- **Download Demo File** goes: the file dates from Sketch 50, tells people to
  install with Sketch Runner, links Larsen's releases, and some of its labels
  do not match their gradients. `docs/easing-gradient-demo.sketch` goes with
  it; git history keeps it.

The README's "More" section follows the menu.

## Approaches

- **A, trim and point at the fork (picked, without the demo item).**
- B, a single "Help and Feedback" item: tidier, but hides the issue tracker.
- C, A plus a hand-built About dialog: shows the version, but adds UI to keep
  up for little gain.

## Not in scope

A new demo file, or bundling one to open in Sketch.
