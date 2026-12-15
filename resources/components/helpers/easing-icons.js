// Easing icons, drawn as Sketch's img-line-diagonal-ease-*-17 icons are: a
// curve from (0, 0) to (1, 1) in a 17 pt square, from (2.5, 14.5) to
// (14.5, 2.5), stroked 1 pt with round caps and joins
const point = (x, y) => `${2.5 + 12 * x} ${14.5 - 12 * y}`

export const curve = ({ x1, y1, x2, y2 }) =>
  `M${point(0, 0)}C${point(x1, y1)} ${point(x2, y2)} ${point(1, 1)}`

export const line = `M${point(0, 0)}L${point(1, 1)}`

// Four steps up, for steps()
export const stairs = 'M2.5 14.5H5.5V11.5H8.5V8.5H11.5V5.5H14.5V2.5'
