<template>
  <figure class="ig-figure ig-explore regression-descent">
    <div class="rd-plots">
      <svg class="ig-canvas ig-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaData">
        <PlotAxes :s="sd" x-name="км" y-name="мин" />
        <line class="rd-line" :x1="sd.px(0)" :y1="sd.py(fit(0))" :x2="sd.px(6)" :y2="sd.py(fit(6))" />
        <line v-for="(p, i) in pts" :key="'r' + i" class="rd-res" :x1="sd.px(p[0])" :y1="sd.py(p[1])" :x2="sd.px(p[0])" :y2="sd.py(fit(p[0]))" />
        <circle v-for="(p, i) in pts" :key="'p' + i" class="ig-dot" :cx="sd.px(p[0])" :cy="sd.py(p[1])" r="4.5" />
      </svg>
      <svg class="ig-canvas ig-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaMap">
        <defs>
          <clipPath :id="clipId">
            <rect :x="sm.left" :y="sm.top" :width="W - sm.left - sm.right" :height="H - sm.top - sm.bottom" />
          </clipPath>
        </defs>
        <PlotAxes :s="sm" :x-name="centered ? 'a′ (сдвиг)' : 'a (сдвиг)'" y-name="b (наклон)" />
        <g :clip-path="`url(#${clipId})`">
          <path v-for="l in levels" :key="l + String(centered)" class="ig-level" :d="contourPath(mse, l, sm, 70)" />
          <polyline class="rd-path" :points="pathPx" />
          <circle class="rd-best" :cx="sm.px(best[0])" :cy="sm.py(best[1])" r="4" />
          <circle class="rd-cur" :cx="sm.px(cur[0])" :cy="sm.py(cur[1])" r="5" />
        </g>
      </svg>
    </div>

    <div class="ig-readout rd-readout">
      <p class="ig-eq">
        время ≈ <span class="ig-col-green">{{ f2(origA) }}</span> + <span class="ig-col-indigo">{{ f2(cur[1]) }}</span>·<i>x</i>
      </p>
      <div class="ig-stat">
        <span>шагов</span><strong>{{ steps }}</strong>
      </div>
      <div class="ig-stat">
        <span>MSE (минимум {{ f2(bestMse) }})</span><strong class="rd-mse">{{ f3(mse(cur[0], cur[1])) }}</strong>
      </div>
      <div class="ig-stat">
        <span>градиент</span><strong>({{ f2(grad[0]) }}, {{ f2(grad[1]) }})</strong>
      </div>
      <div class="ig-verdict" :class="verdict.cls">
        {{ verdict.text }}
      </div>
    </div>

    <div class="ig-controls rd-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">η</span>
        <input v-model.number="eta" class="ig-slider" type="range" min="0.005" max="0.5" step="0.005" aria-label="Скорость обучения η" @input="reset" />
        <span class="ig-slider-value">{{ eta.toFixed(3) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="run(10)">
          ▶ 10 шагов
        </button>
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="run(100)">
          ▶ 100 шагов
        </button>
        <button type="button" class="ig-btn" :disabled="playing || steps === 0" @click="reset">
          сначала
        </button>
      </div>
      <label class="ig-toggle">
        <input v-model="centered" type="checkbox" @change="reset" />
        центрировать расстояние: <i>x</i> − {{ f2(xMean) }}
      </label>
    </div>
    <TryList v-if="tries" :tries="tt" />
    <figcaption v-if="label" class="ig-caption ig-caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { contourPath, makeScale } from '../interactive/calc'
import { useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  points?: Array<[number, number]>
  eta?: number
  label?: string
  tries?: boolean
}>(), {
  points: () => [[1, 14], [2, 17], [3, 22], [4, 23], [5, 29]],
  eta: 0.05,
  tries: true,
})

const pts = props.points
const n = pts.length
const xMean = pts.reduce((s, p) => s + p[0], 0) / n
const W = 360
const H = 280
const sd = makeScale([0, 6], [0, 35], W, H)
const sm = makeScale([-2, 28], [-2, 8], W, H)
const clipId = `rd-${useId()}`

const centered = ref(false)
const eta = ref(props.eta)
const steps = ref(0)

// признак: x или x − x̄; модель a + b·признак
const feat = (x: number) => (centered.value ? x - xMean : x)
const mse = (a: number, b: number) => pts.reduce((s, [x, y]) => s + (a + b * feat(x) - y) ** 2, 0) / n
const gradAt = (a: number, b: number) => {
  let ga = 0
  let gb = 0
  for (const [x, y] of pts) {
    const r = a + b * feat(x) - y
    ga += r
    gb += r * feat(x)
  }
  return [2 * ga / n, 2 * gb / n]
}
// точный минимум — нормальные уравнения (урок 19 раздела линейной алгебры)
const best = computed(() => {
  const sx = pts.reduce((s, p) => s + feat(p[0]), 0)
  const sy = pts.reduce((s, p) => s + p[1], 0)
  const sxx = pts.reduce((s, p) => s + feat(p[0]) ** 2, 0)
  const sxy = pts.reduce((s, p) => s + feat(p[0]) * p[1], 0)
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx)
  return [(sy - b * sx) / n, b]
})
const bestMse = computed(() => mse(best.value[0], best.value[1]))
const levels = computed(() => [0.5, 1, 2, 4, 8, 16, 32, 64, 128].map((v) => bestMse.value + v))

const path = computed(() => {
  const out: Array<[number, number]> = [[0, 0]]
  for (let i = 0; i < steps.value; i++) {
    const [a, b] = out[out.length - 1]
    if (Math.abs(a) + Math.abs(b) > 1e6) break
    const [ga, gb] = gradAt(a, b)
    out.push([a - eta.value * ga, b - eta.value * gb])
  }
  return out
})
const cur = computed(() => path.value[path.value.length - 1])
const grad = computed(() => gradAt(cur.value[0], cur.value[1]))
const diverged = computed(() => Math.abs(cur.value[0]) + Math.abs(cur.value[1]) > 200)
const pathPx = computed(() => path.value
  .filter((_, i) => i < 400 || i % 4 === 0 || i === path.value.length - 1)
  .map(([a, b]) => `${sm.px(Math.max(-50, Math.min(80, a))).toFixed(1)},${sm.py(Math.max(-50, Math.min(60, b))).toFixed(1)}`)
  .join(' '))
const origA = computed(() => (centered.value ? cur.value[0] - cur.value[1] * xMean : cur.value[0]))
const fit = (x: number) => origA.value + cur.value[1] * x

const verdict = computed(() => {
  if (diverged.value) return { cls: 'ig-verdict--neg', text: 'Расходится: η слишком велика для самого крутого направления' }
  const gap = mse(cur.value[0], cur.value[1]) - bestMse.value
  if (steps.value === 0) return { cls: 'ig-verdict--zero', text: 'Старт из нуля: a = 0, b = 0' }
  if (gap < 0.01) return { cls: 'ig-verdict--pos', text: `Дошли до минимума за ${steps.value} шагов` }
  return { cls: 'ig-verdict--zero', text: `До минимума MSE осталось ${f3(gap)}` }
})

const f2 = (v: number) => (Math.abs(v) > 999 ? v.toExponential(1) : Number(v.toFixed(2)).toString()).replace('-', '−')
const f3 = (v: number) => (Math.abs(v) > 999 ? v.toExponential(1) : Number(v.toFixed(3)).toString()).replace('-', '−')

const { t: time, playing, play, stop } = useTimeline(0, 40)
watch(time, (v) => {
  steps.value = Math.floor(v + 1e-9)
})
function run(k: number) {
  // короткий прогон медленнее, чтобы были видны отдельные шаги
  play(steps.value, steps.value + k)
}
function reset() {
  stop()
  time.value = 0
  steps.value = 0
}

const ariaData = computed(() => `Пять заказов и прямая время ≈ ${f2(origA.value)} + ${f2(cur.value[1])}·x.`)
const ariaMap = computed(() => `Линии уровня MSE по параметрам и путь градиентного спуска: ${steps.value} шагов, точка (${f2(cur.value[0])}, ${f2(cur.value[1])}).`)

const tt = useTries('regression-descent', [
  {
    id: 'slow',
    text: 'Без центрирования сделай 100 шагов при η = 0.05. Дошёл ли спуск до наклона 3.6 и сдвига 10.2?',
    check: () => !centered.value && Math.abs(eta.value - 0.05) < 1e-9 && steps.value >= 100,
  },
  {
    id: 'diverge',
    text: 'Без центрирования найди η, при которой спуск разлетается. Граница меньше 0.1.',
    check: () => !centered.value && diverged.value,
  },
  {
    id: 'center',
    text: 'Включи центрирование и подбери η, при которой 10 шагов хватает, чтобы дойти до минимума.',
    check: () => centered.value && steps.value <= 10 && steps.value > 0 && mse(cur.value[0], cur.value[1]) - bestMse.value < 0.01,
  },
], playing)
</script>

<style scoped>
.rd-plots {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
@container (max-width: 560px) {
  .rd-plots { grid-template-columns: 1fr; }
}
.rd-readout { margin-top: 0.6rem; }
.rd-line { stroke: var(--vp-c-brand-1); stroke-width: 2.25; stroke-linecap: round; }
.rd-res { stroke: var(--vp-c-red-1); stroke-width: 1.5; stroke-dasharray: 3 2; }
.rd-path { fill: none; stroke: var(--vp-c-warning-1); stroke-width: 1.5; stroke-linejoin: round; }
.rd-best { fill: var(--vp-c-green-1); }
.rd-cur { fill: var(--vp-c-brand-1); stroke: var(--vp-c-bg); stroke-width: 1.5; }
.rd-mse { color: var(--vp-c-red-1); }
.rd-controls { flex-direction: column; align-items: stretch; }
.regression-descent .ig-verdict { min-height: 2.2em; }
</style>
