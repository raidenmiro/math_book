/* ---------------------------------------------------------------------------
 * Геометрия координатной плоскости для интерактивов.
 *
 * Чистые функции без Vue: переводят математические координаты в пиксели
 * viewBox 360×360 и обратно, строят стрелки, снапят и ограничивают.
 * Используются <PlaneCanvas>, <PlaneArrow> и самими сценами.
 * ------------------------------------------------------------------------- */

export interface Vec { x: number; y: number }

export const VIEW = 360
export const CENTER = 180
export const UNIT = 30
export const TICKS = [-4, -3, -2, -1, 1, 2, 3, 4]
export const LIMIT = 4.5

export const toPx = (x: number) => CENTER + x * UNIT
export const toPy = (y: number) => CENTER - y * UNIT
export const toScreen = (v: Vec): Vec => ({ x: toPx(v.x), y: toPy(v.y) })
export const fromScreen = (p: Vec): Vec => ({ x: (p.x - CENTER) / UNIT, y: (CENTER - p.y) / UNIT })

export const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** Снап к шагу (по умолчанию 0.5) и ограничение полем. */
export function snap(v: number, step = 0.5, limit = LIMIT) {
  return clamp(Math.round(v / step) * step, -limit, limit)
}

export const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y
export const norm = (v: Vec) => Math.hypot(v.x, v.y)
export const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps

/** Угол между векторами в градусах (0…180), 0 если один из них нулевой. */
export function angleBetween(a: Vec, b: Vec) {
  const d = norm(a) * norm(b)
  if (d < 1e-9) return 0
  return Math.acos(clamp(dot(a, b) / d, -1, 1)) * 180 / Math.PI
}

/** Полярный угол вектора в градусах (0…360). */
export function polarDeg(v: Vec) {
  if (v.x === 0 && v.y === 0) return 0
  const deg = Math.atan2(v.y, v.x) * 180 / Math.PI
  return deg < 0 ? deg + 360 : deg
}

/** Расстояние от точки до отрезка (в пикселях экрана). */
export function distToSegment(p: Vec, s: Vec, t: Vec) {
  const dx = t.x - s.x
  const dy = t.y - s.y
  const len2 = dx * dx + dy * dy
  const k = len2 > 0 ? clamp(((p.x - s.x) * dx + (p.y - s.y) * dy) / len2, 0, 1) : 0
  return Math.hypot(p.x - (s.x + k * dx), p.y - (s.y + k * dy))
}

/** Древко стрелки (экранные координаты), укороченное под наконечник. */
export function arrowShaft(from: Vec, to: Vec, inset = 10): Vec {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return { ...from }
  const k = Math.max(len - inset, 0) / len
  return { x: from.x + dx * k, y: from.y + dy * k }
}

/** Наконечник стрелки как строка points для <polygon>. */
export function arrowHead(from: Vec, to: Vec, size = 14, half = 5.5) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = to.x - ux * size
  const by = to.y - uy * size
  return `${to.x},${to.y} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`
}

/** Точка рядом с концом стрелки, сдвинутая перпендикулярно — для подписи. */
export function sideLabel(from: Vec, to: Vec, offset = 16): Vec {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  return { x: to.x - dy / len * offset, y: to.y + dx / len * offset + 4 }
}

/** Число для показа: до 2 знаков, настоящий минус. */
export function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}

/** Число в скобках, если отрицательное: 3·(−1). */
export function wrap(v: number) {
  return v < 0 ? `(${fmt(v)})` : fmt(v)
}

export const fmtVec = (v: Vec) => `(${fmt(v.x)}, ${fmt(v.y)})`

/** Обрезать бесконечную прямую p + t·u квадратом поля [-lim, lim]². */
export function clipLine(p: Vec, u: Vec, lim = LIMIT + 0.5): [Vec, Vec] | null {
  let t0 = -Infinity
  let t1 = Infinity
  for (const [pc, uc] of [[p.x, u.x], [p.y, u.y]] as const) {
    if (Math.abs(uc) < 1e-12) {
      if (pc < -lim || pc > lim) return null
      continue
    }
    const ta = (-lim - pc) / uc
    const tb = (lim - pc) / uc
    t0 = Math.max(t0, Math.min(ta, tb))
    t1 = Math.min(t1, Math.max(ta, tb))
  }
  if (t0 > t1) return null
  return [{ x: p.x + u.x * t0, y: p.y + u.y * t0 }, { x: p.x + u.x * t1, y: p.y + u.y * t1 }]
}
