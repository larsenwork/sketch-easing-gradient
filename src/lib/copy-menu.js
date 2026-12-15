/* globals NSMenu, NSMenuItem, NSImage, NSString, NSUTF8StringEncoding,
   NSPasteboard, NSPasteboardTypeString, NSPopUpButtonCell, NSFont,
   NSMakeRect, NSMakeSize */
import ObjCClass from 'cocoascript-class'
import sketchIcons from './sketch-icons'

const NSControlSizeSmall = 1

// The copy menu, as the Color panel's copy button opens one: a native menu
// under the button, with Sketch's own icons, groups split by separators,
// and a submenu for UIKit's two languages. Picking an item puts its code
// on the clipboard. The page sends the items and their code.

// A menu item's action needs an Objective-C object to call. Its tag says
// which item was picked.
let Target
function targetClass() {
  if (!Target) {
    Target = ObjCClass({
      classname: 'EasingGradientCopyMenuTarget',
      utils: null,
      'pick:': function pick(sender) {
        this.utils.pick(sender.tag())
      },
    })
  }
  return Target
}

// Sketch's own 17 pt icon, as a template image so the menu tints it
function sketchImage(name) {
  const svg = name && sketchIcons[name]
  if (!svg) return null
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

// groups: arrays of { title, icon, code, copied } or { title, icon, items };
// rect: the page's button, in points from the page's top left. Returns the
// item picked, or null.
export default function showCopyMenu(browserWindow, { groups, rect }) {
  const contentView = browserWindow._panel.contentView() // eslint-disable-line no-underscore-dangle
  const picks = []
  let picked = null
  const target = targetClass().new()
  target.utils = NSDictionary.dictionaryWithDictionary({ // eslint-disable-line no-undef
    pick: tag => {
      picked = picks[tag]
    },
  })

  const add = (menu, option) => {
    const item = NSMenuItem.alloc().initWithTitle_action_keyEquivalent(
      option.title,
      option.items ? null : NSSelectorFromString('pick:'), // eslint-disable-line no-undef
      ''
    )
    item.setImage(sketchImage(option.icon))
    if (option.items) {
      const submenu = NSMenu.alloc().initWithTitle(option.title)
      submenu.setAutoenablesItems(false)
      option.items.forEach(child => add(submenu, child))
      item.setSubmenu(submenu)
    } else {
      item.setTarget(target)
      item.setTag(picks.length)
      picks.push(option)
    }
    menu.addItem(item)
  }

  const menu = NSMenu.alloc().initWithTitle('')
  menu.setAutoenablesItems(false)
  groups.forEach((group, index) => {
    if (index > 0) menu.addItem(NSMenuItem.separatorItem())
    group.forEach(option => add(menu, option))
  })

  // Shown by a popup button's cell, as the easing menu is: in Sketch's 11 pt
  // menu type, and with its icons. A pull-down cell, or
  // popUpMenuPositioningItem, shows the menu at 13 pt and drops the icons.
  // With no current item, the cell lines the first item up over the frame
  // it's given, so the frame sits just under the button: the menu opens
  // below it, as Sketch's copy menu does.
  const cell = NSPopUpButtonCell.alloc().initTextCell_pullsDown('', false)
  cell.setControlSize(NSControlSizeSmall)
  cell.setFont(NSFont.systemFontOfSize(11))
  cell.setMenu(menu)
  cell.selectItem(null)
  const height = contentView.bounds().size.height
  const gap = 4
  cell.performClickWithFrame_inView(
    NSMakeRect(
      rect.x,
      height - rect.y - 2 * rect.height - gap,
      rect.width,
      rect.height
    ),
    contentView
  )

  if (!picked) return null
  const pasteboard = NSPasteboard.generalPasteboard()
  pasteboard.clearContents()
  pasteboard.setString_forType(picked.code, NSPasteboardTypeString)
  return picked
}
