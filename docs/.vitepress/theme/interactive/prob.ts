/* ---------------------------------------------------------------------------
 * Помощники для интерактивов раздела «Теория вероятностей».
 *
 * Чистые функции без Vue: генератор случайных чисел с зерном (чтобы сцену
 * можно было воспроизвести и проверить в тестах), вероятности дискретных
 * распределений и функция распределения нормального закона.
 * ------------------------------------------------------------------------- */

/** Генератор mulberry32: равномерные числа в [0, 1) из 32-битного зерна. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Число сочетаний C(n, k) в плавающей точке (точно до n ≈ 1000 для наших задач). */
export function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0
  k = Math.min(k, n - k)
  let r = 1
  for (let i = 1; i <= k; i++) r = r * (n - k + i) / i
  return r
}

/** P(X = k) для биномиального распределения B(n, p). */
export function binomPmf(n: number, p: number, k: number) {
  if (k < 0 || k > n) return 0
  if (p === 0) return k === 0 ? 1 : 0
  if (p === 1) return k === n ? 1 : 0
  // через логарифмы, чтобы p^k при больших n не уходило в ноль раньше времени
  return Math.exp(Math.log(choose(n, k)) + k * Math.log(p) + (n - k) * Math.log(1 - p))
}

/** P(X = k) для распределения Пуассона с параметром λ. */
export function poissonPmf(lambda: number, k: number) {
  if (k < 0) return 0
  if (lambda === 0) return k === 0 ? 1 : 0
  let logFact = 0
  for (let i = 2; i <= k; i++) logFact += Math.log(i)
  return Math.exp(k * Math.log(lambda) - lambda - logFact)
}

/** Функция ошибок (Abramowitz–Stegun 7.1.26, погрешность < 1.5·10⁻⁷). */
export function erf(x: number) {
  const s = Math.sign(x)
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)
  return s * y
}

/** Φ(z): вероятность, что стандартная нормальная величина меньше z. */
export const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))

export const normPdf = (x: number, mu = 0, sigma = 1) =>
  Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI))

/** Число без хвоста нулей и с типографским минусом. */
export function fmt(v: number, digits = 3) {
  if (!Number.isFinite(v)) return '—'
  return Number(v.toFixed(digits)).toString().replace('-', '−')
}

/** Вероятность в процентах: мелкие значения не превращаются в «0%». */
export function pct(p: number) {
  const v = p * 100
  if (v === 0) return '0%'
  if (v < 0.1) return '< 0.1%'
  return `${fmt(v, v < 10 ? 1 : 0)}%`
}
