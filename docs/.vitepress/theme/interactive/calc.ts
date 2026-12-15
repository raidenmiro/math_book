/* ---------------------------------------------------------------------------
 * Помощники для интерактивов раздела «Математический анализ».
 *
 * Чистые функции без Vue: шкалы графиков, «круглые» деления, ломаная по
 * функции, линии уровня (marching squares), численная производная.
 * ------------------------------------------------------------------------- */

export interface Scale {
  x0: number
  x1: number
  y0: number
  y1: number
  /** Поля полотна в пикселях viewBox. */
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
  px: (x: number) => number
  py: (y: number) => number
  /** Обратно: пиксели viewBox → математические координаты. */
  ix: (px: number) => number
  iy: (py: number) => number
}

export function makeScale(
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  width = 360,
  height = 280,
  pad: Partial<Record<'left' | 'right' | 'top' | 'bottom', number>> = {},
): Scale {
  const left = pad.left ?? 36
  const right = pad.right ?? 12
  const top = pad.top ?? 12
  const bottom = pad.bottom ?? 28
  const w = width - left - right
  const h = height - top - bottom
  return {
    x0, x1, y0, y1, left, right, top, bottom, width, height,
    px: (x) => left + (x - x0) / (x1 - x0) * w,
    py: (y) => top + h - (y - y0) / (y1 - y0) * h,
    ix: (p) => x0 + (p - left) / w * (x1 - x0),
    iy: (p) => y0 + (top + h - p) / h * (y1 - y0),
  }
}

/** Шаг делений 1, 2 или 5 × 10ᵏ, чтобы на отрезке было около `count` делений. */
export function niceStep(span: number, count = 6) {
  const raw = span / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const m = raw / pow
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * pow
}

export function ticks(min: number, max: number, count = 6) {
  const step = niceStep(max - min, count)
  const out: number[] = []
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + 1e-9; v += step) {
    out.push(Number((Math.round(v / step) * step).toPrecision(12)))
  }
  return out
}

/**
 * Путь SVG графика функции. Точки вне [y0 − запас, y1 + запас] и NaN
 * разрывают линию, поэтому ln x и 1/x рисуются без «вертикальных стен».
 */
export function fnPath(f: (x: number) => number, s: Scale, from = s.x0, to = s.x1, n = 240) {
  const margin = (s.y1 - s.y0) * 0.5
  let d = ''
  let pen = false
  for (let i = 0; i <= n; i++) {
    const x = from + (to - from) * i / n
    const y = f(x)
    if (!Number.isFinite(y) || y < s.y0 - margin || y > s.y1 + margin) {
      pen = false
      continue
    }
    d += `${pen ? 'L' : 'M'}${s.px(x).toFixed(1)},${s.py(y).toFixed(1)}`
    pen = true
  }
  return d
}

/** Центральная разность: производная там, где формулы под рукой нет. */
export const numDeriv = (f: (x: number) => number, x: number, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h)

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))

/**
 * Линии уровня f(x, y) = level на сетке n × n (marching squares).
 * Возвращает путь SVG в пикселях шкалы `s`.
 */
export function contourPath(f: (x: number, y: number) => number, level: number, s: Scale, n = 60) {
  const xs = Array.from({ length: n + 1 }, (_, i) => s.x0 + (s.x1 - s.x0) * i / n)
  const ys = Array.from({ length: n + 1 }, (_, j) => s.y0 + (s.y1 - s.y0) * j / n)
  const v = xs.map((x) => ys.map((y) => f(x, y) - level))
  let d = ''
  const pt = (x: number, y: number) => `${s.px(x).toFixed(1)},${s.py(y).toFixed(1)}`
  // точка пересечения уровня с ребром клетки
  const lerpEdge = (xa: number, ya: number, va: number, xb: number, yb: number, vb: number) => {
    const k = va / (va - vb)
    return [xa + (xb - xa) * k, ya + (yb - ya) * k] as const
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = v[i][j]; const b = v[i + 1][j]; const c = v[i + 1][j + 1]; const e = v[i][j + 1]
      const x0 = xs[i]; const x1 = xs[i + 1]; const y0 = ys[j]; const y1 = ys[j + 1]
      const cross: Array<readonly [number, number]> = []
      if ((a < 0) !== (b < 0)) cross.push(lerpEdge(x0, y0, a, x1, y0, b))
      if ((b < 0) !== (c < 0)) cross.push(lerpEdge(x1, y0, b, x1, y1, c))
      if ((c < 0) !== (e < 0)) cross.push(lerpEdge(x1, y1, c, x0, y1, e))
      if ((e < 0) !== (a < 0)) cross.push(lerpEdge(x0, y1, e, x0, y0, a))
      if (cross.length === 2) d += `M${pt(...cross[0])}L${pt(...cross[1])}`
      else if (cross.length === 4) d += `M${pt(...cross[0])}L${pt(...cross[1])}M${pt(...cross[2])}L${pt(...cross[3])}`
    }
  }
  return d
}

/** Наконечник стрелки (пиксели) как points для <polygon>. */
export function headPoints(x1: number, y1: number, x2: number, y2: number, size = 9, half = 4) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = x2 - ux * size
  const by = y2 - uy * size
  return `${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`
}

/** Точка SVG-указателя в координатах viewBox. */
export function svgPoint(e: PointerEvent, el: SVGSVGElement, width: number, height: number) {
  const r = el.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * width, y: (e.clientY - r.top) / r.height * height }
}

export const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b)

export interface FnSpec {
  /** Подпись функции для формулы-показа. */
  name: string
  f: (x: number) => number
  df: (x: number) => number
  /** Подпись производной. */
  dName: string
  x: [number, number]
  y: [number, number]
  /** Диапазон для графика производной. */
  dy: [number, number]
  xName?: string
  yName?: string
}

export const FUNCS: Record<string, FnSpec> = {
  budget: {
    name: '20√x', f: (x) => 20 * Math.sqrt(x), df: (x) => 10 / Math.sqrt(x), dName: '10/√x',
    x: [0, 40], y: [0, 140], dy: [0, 8], xName: 'бюджет, тыс. ₽', yName: 'заявки',
  },
  square: {
    name: 'x²', f: (x) => x * x, df: (x) => 2 * x, dName: '2x',
    x: [-3, 3], y: [-1, 9], dy: [-6, 6],
  },
  cubic: {
    name: 'x³ − 3x', f: (x) => x ** 3 - 3 * x, df: (x) => 3 * x * x - 3, dName: '3x² − 3',
    x: [-2.2, 2.2], y: [-5, 5], dy: [-4, 12],
  },
  exp: {
    name: 'eˣ', f: Math.exp, df: Math.exp, dName: 'eˣ',
    x: [-3, 2.4], y: [-1, 10], dy: [-1, 10],
  },
  ln: {
    name: 'ln x', f: Math.log, df: (x) => 1 / x, dName: '1/x',
    x: [0, 6], y: [-3, 2.5], dy: [0, 5],
  },
}
