/* globals NSMenu, NSMenuItem, NSImage, NSString, NSUTF8StringEncoding,
   NSFont, NSPopUpButtonCell, NSMakeRect, NSMakeSize */

// A picker's menu, shown the way Sketch shows its own popup menus, such as
// Easing in the prototyping panel: a native menu, groups split by
// separators, and a check mark on the current item. Items can have a 17 pt
// icon, as the easing curves do, can be disabled, and can be checked on their
// own, so a menu can check one item per group. The page sends its items; this
// only shows them.

const NSControlSizeSmall = 1

// A 17 pt template image from an SVG path in a 17 pt square, drawn as
// Sketch's img-line-diagonal-ease-*-17 icons are: a 1 pt stroke with round
// caps and joins
function icon(path) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 17 17"><path d="${path}" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  const data = NSString.stringWithString(svg).dataUsingEncoding(
    NSUTF8StringEncoding
  )
  // NSImage reads SVG on macOS 14 and later. Earlier, the item has no icon.
  const image = NSImage.alloc().initWithData(data)
  if (!image) return null
  image.setSize(NSMakeSize(17, 17))
  image.setTemplate(true)
  return image
}

// groups: arrays of { title, value, icon?, checked?, disabled? } ; rect: the
// page's button, in points from the page's top left. When any option has
// checked, the menu checks the options with checked: true; otherwise it
// checks the option equal to value. Either way, value picks the item lined up
// over the button. Multi-check mode means at least one option has a checked
// field, true or false. In it, value must name a checked item, the one lined
// up over the button: a dismissed menu leaves that item selected, which can't
// be told from picking it. Returns the value picked, or null when the menu closed
// without a pick or the pick was already checked.
export default function showPopupMenu(browserWindow, { groups, value, rect }) {
  const contentView = browserWindow._panel.contentView() // eslint-disable-line no-underscore-dangle
  const menu = NSMenu.alloc().initWithTitle('')
  menu.setAutoenablesItems(false)
  const values = []
  let selected = null
  const multiCheck = groups.some(group =>
    group.some(option => option.checked !== undefined)
  )
  const checkedItems = []
  const allItems = []
  groups.forEach((group, index) => {
    if (index > 0) menu.addItem(NSMenuItem.separatorItem())
    group.forEach(option => {
      const item = NSMenuItem.alloc().initWithTitle_action_keyEquivalent(
        option.title,
        null,
        ''
      )
      if (option.icon) item.setImage(icon(option.icon))
      if (option.disabled) item.setEnabled(false)
      item.setTag(values.length)
      values.push(option.value)
      menu.addItem(item)
      if (option.value === value) selected = item
      if (multiCheck) {
        allItems.push({ item, checked: !!option.checked })
        if (option.checked) checkedItems.push(item)
      }
    })
  })

  // A popup button's cell lines the current item up over the button, as
  // Sketch's popup buttons do. It needs no button in the window.
  const cell = NSPopUpButtonCell.alloc().initTextCell_pullsDown('', false)
  cell.setControlSize(NSControlSizeSmall)
  cell.setFont(NSFont.systemFontOfSize(11))
  // The cell moves the check mark to the item it selects, and setMenu can
  // select the first item. With several checked items, the page decides which
  // are checked, so stop the cell before it gets the menu, then set every
  // state, whatever the cell did.
  if (multiCheck) cell.setAltersStateOfSelectedItem(false)
  cell.setMenu(menu)
  // The cell has its own auto-enabling, apart from the menu's: off, so the
  // disabled items stay disabled
  cell.setAutoenablesItems(false)
  allItems.forEach(({ item, checked }) => item.setState(checked ? 1 : 0))
  if (selected) cell.selectItem(selected)
  else cell.selectItem(null)
  const height = contentView.bounds().size.height
  const frame = NSMakeRect(
    rect.x,
    height - rect.y - rect.height,
    rect.width,
    rect.height
  )
  cell.performClickWithFrame_inView(frame, contentView)

  const picked = cell.selectedItem()
  if (!picked) return null
  // Closing the menu leaves the lined-up item selected, so it counts as no
  // pick, whether or not it is checked
  if (selected && picked.isEqual(selected)) return null
  if (checkedItems.some(item => picked.isEqual(item))) return null
  return values[picked.tag()]
}
