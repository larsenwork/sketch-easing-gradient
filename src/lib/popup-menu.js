/* globals NSMenu, NSMenuItem, NSImage, NSString, NSUTF8StringEncoding,
   NSFont, NSPopUpButtonCell, NSMakeRect, NSMakeSize */

// A picker's menu, shown the way Sketch shows its own popup menus, such as
// Easing in the prototyping panel: a native menu, groups split by
// separators, and a check mark on the current item. Items can have a 17 pt
// icon, as the easing curves do. The page sends its items; this only shows
// them.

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

// groups: arrays of { title, value, icon? } ; rect: the page's button, in
// points from the page's top left. Returns the value picked, or null when
// the menu closed without a change.
export default function showPopupMenu(browserWindow, { groups, value, rect }) {
  const contentView = browserWindow._panel.contentView() // eslint-disable-line no-underscore-dangle
  const menu = NSMenu.alloc().initWithTitle('')
  menu.setAutoenablesItems(false)
  const values = []
  let selected = null
  groups.forEach((group, index) => {
    if (index > 0) menu.addItem(NSMenuItem.separatorItem())
    group.forEach(option => {
      const item = NSMenuItem.alloc().initWithTitle_action_keyEquivalent(
        option.title,
        null,
        ''
      )
      if (option.icon) item.setImage(icon(option.icon))
      item.setTag(values.length)
      values.push(option.value)
      menu.addItem(item)
      if (option.value === value) selected = item
    })
  })

  // A popup button's cell lines the current item up over the button, as
  // Sketch's popup buttons do. It needs no button in the window.
  const cell = NSPopUpButtonCell.alloc().initTextCell_pullsDown('', false)
  cell.setControlSize(NSControlSizeSmall)
  cell.setFont(NSFont.systemFontOfSize(11))
  cell.setMenu(menu)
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
  if (!picked || (selected && picked.isEqual(selected))) return null
  return values[picked.tag()]
}
