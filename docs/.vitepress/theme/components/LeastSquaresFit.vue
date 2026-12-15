<template>
  <figure class="ig-figure ig-explore lsq-fit">
    <div class="ig-explore-grid">
      <svg class="ig-canvas lsq-canvas" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaLabel">
        <line v-for="v in xTicks" :key="'gx' + v" class="lsq-grid" :x1="px(v)" :y1="py(Y0)" :x2="px(v)" :y2="py(Y1)" />
        <line v-for="v in yTicks" :key="'gy' + v" class="lsq-grid" :x1="px(X0)" :y1="py(v)" :x2="px(X1)" :y2="py(v)" />
        <line class="lsq-axis" :x1="px(X0)" :y1="py(Y0)" :x2="px(X1)" :y2="py(Y0)" />
        <line class="lsq-axis" :x1="px(X0)" :y1="py(Y0)" :x2="px(X0)" :y2="py(Y1)" />
        <text v-for="v in xTicks" :key="'tx' + v" class="lsq-tick" :x="px(v)" :y="py(Y0) + 14" text-anchor="middle">{{ v }}</text>
        <text v-for="v in yTicks" :key="'ty' + v" class="lsq-tick" :x="px(X0) - 6" :y="py(v) + 3" text-anchor="end">{{ v }}</text>
        <text class="lsq-axis-name" :x="px(X1)" :y="py(Y0) + 26" text-anchor="end">{{ xName }}</text>
        <text class="lsq-axis-name" :x="px(X0) + 4" :y="py(Y1) + 10">{{ yName }}</text>

        <g v-if="squares">
          <rect
            v-for="(r, i) in res" :key="'sq' + i"
            class="lsq-square" :class="r >= 0 ? 'is-up' : 'is-down'"
            :x="px(pts[i][0])"
            :y="Math.min(py(pts[i][1]), py(fit(pts[i][0])))"
            :width="Math.abs(py(pts[i][1]) - py(fit(pts[i][0])))"
            :height="Math.abs(py(pts[i][1]) - py(fit(pts[i][0])))"
          />
        </g>
        <line class="lsq-line" :x1="px(X0)" :y1="py(fit(X0))" :x2="px(X1)" :y2="py(fit(X1))" />
        <line
          v-for="(p, i) in pts" :key="'r' + i" class="lsq-res"
          :x1="px(p[0])" :y1="py(p[1])" :x2="px(p[0])" :y2="py(fit(p[0]))"
        />
        <circle v-for="(p, i) in pts" :key="'p' + i" class="lsq-point" :cx="px(p[0])" :cy="py(p[1])" r="4.5" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>y</i> = <span class="ig-col-green">{{ fmt(a) }}</span> + <span class="ig-col-indigo">{{ fmt(b) }}</span>·<i>x</i>
        </p>
        <div class="ig-stat">
          <span>сумма квадратов ошибок</span><strong class="lsq-sse">{{ fmt(sse) }}</strong>
        </div>
        <div class="ig-stat">
          <span>минимум</span><strong>{{ fmt(bestSse) }}</strong>
        </div>
        <div class="ig-stat">
          <span>сумма ошибок</span><strong>{{ fmt(sumRes) }}</strong>
        </div>
        <div class="ig-verdict" :class="isBest ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ isBest
            ? 'Это метод наименьших квадратов: меньше суммы квадратов не бывает'
            : `До минимума: ${fmt(sse - bestSse)}. Площадь всех квадратов можно уменьшить` }}
        </div>
        <p class="ig-eq-note">
          Отрезки — ошибки прогноза, квадраты — их квадраты. Метод наименьших
          квадратов ищет прямую с наименьшей общей площадью квадратов.
        </p>
      </div>
    </div>

    <div class="ig-controls lsq-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-green">сдвиг</span>
        <input v-model.number="a" class="ig-slider" type="range" :min="aRange[0]" :max="aRange[1]" step="0.1" aria-label="Свободный член" @input="onSlide" />
        <span class="ig-slider-value">{{ fmt(a) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-indigo">наклон</span>
        <input v-model.number="b" class="ig-slider" type="range" :min="bRange[0]" :max="bRange[1]" step="0.1" aria-label="Наклон" @input="onSlide" />
        <span class="ig-slider-value">{{ fmt(b) }}</span>
      </div>
      <div class="lsq-row">
        <button type="button" class="ig-btn" :disabled="playing || isBest" @click="fitBest">
          ▶ подогнать
        </button>
        <label class="ig-toggle">
          <input v-model="squares" type="checkbox" />
          квадраты ошибок
        </label>
      </div>
    </div>
    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, near } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  points?: Array<[number, number]>
  xMax?: number
  yMax?: number
  xName?: string
  yName?: string
  start?: [number, number]
  label?: string
  tries?: boolean
}>(), {
  points: () => [[1, 14], [2, 17], [3, 22], [4, 23], [5, 29]],
  xMax: 6,
  yMax: 35,
  xName: 'км',
  yName: 'мин',
  start: () => [16, 2],
  tries: true,
})

const pts = props.points
const W = 360
const H = 280
const M = { l: 34, r: 10, t: 10, b: 32 }
const X0 = 0
const X1 = props.xMax
const Y0 = 0
const Y1 = props.yMax
const px = (x: number) => M.l + (x - X0) / (X1 - X0) * (W - M.l - M.r)
const py = (y: number) => H - M.b - (y - Y0) / (Y1 - Y0) * (H - M.t - M.b)
const xTicks = Array.from({ length: Math.floor(X1) + 1 }, (_, i) => i)
const yStep = Y1 > 20 ? 5 : 2
const yTicks = Array.from({ length: Math.floor(Y1 / yStep) + 1 }, (_, i) => i * yStep)

// Метод наименьших квадратов для прямой: решение нормальных уравнений
const n = pts.length
const sx = pts.reduce((s, p) => s + p[0], 0)
const sy = pts.reduce((s, p) => s + p[1], 0)
const sxx = pts.reduce((s, p) => s + p[0] * p[0], 0)
const sxy = pts.reduce((s, p) => s + p[0] * p[1], 0)
const bBest = (n * sxy - sx * sy) / (n * sxx - sx * sx)
const aBest = (sy - bBest * sx) / n
const aRange = [Math.floor(aBest - 10), Math.ceil(aBest + 10)]
const bRange = [Math.floor(bBest - 4), Math.ceil(bBest + 4)]

const a = ref(props.start[0])
const b = ref(props.start[1])
const squares = ref(true)

const fit = (x: number) => a.value + b.value * x
const res = computed(() => pts.map(([x, y]) => y - fit(x)))
const sse = computed(() => res.value.reduce((s, r) => s + r * r, 0))
const sumRes = computed(() => res.value.reduce((s, r) => s + r, 0))
const bestSse = pts.reduce((s, [x, y]) => s + (y - aBest - bBest * x) ** 2, 0)
const isBest = computed(() => sse.value - bestSse < 0.005)

const { t: time, playing, play, stop } = useTimeline(0, 1100)
let from = [0, 0]
watch(time, (v) => {
  if (!playing.value && v < 1) return
  const k = v >= 1 ? 1 : ease(v)
  a.value = Math.round(lerp(from[0], aBest, k) * 1000) / 1000
  b.value = Math.round(lerp(from[1], bBest, k) * 1000) / 1000
})
const byButton = ref(false)
function fitBest() {
  byButton.value = true
  from = [a.value, b.value]
  play(0, 1)
}

function onSlide() {
  stop()
  time.value = 0
  byButton.value = false
}

const ariaLabel = computed(() =>
  `Точки данных и прямая y = ${fmt(a.value)} + ${fmt(b.value)}·x. Сумма квадратов ошибок ${fmt(sse.value)}, минимум ${fmt(bestSse)}.`,
)

const t = useTries('least-squares', [
  {
    id: 'hand',
    text: `Ползунками сведи сумму квадратов ниже ${fmt(Math.ceil(bestSse * 1.5))}, не нажимая «подогнать».`,
    check: () => !playing.value && !byButton.value && sse.value < Math.ceil(bestSse * 1.5),
  },
  {
    id: 'zero-sum',
    text: 'Найди прямую с суммой ошибок 0, которая всё же <b>не</b> лучшая. Значит, нулевой суммы мало.',
    check: () => near(sumRes.value, 0, 0.05) && sse.value > bestSse + 5,
  },
  {
    id: 'best',
    text: 'Нажми «подогнать» и посмотри на сумму ошибок у лучшей прямой.',
    check: () => isBest.value,
  },
], playing)
</script>

<style scoped>
.lsq-canvas { width: 100%; height: auto; }
.lsq-grid { stroke: var(--vp-c-divider); stroke-opacity: 0.55; }
.lsq-axis { stroke: var(--vp-c-text-3); }
.lsq-tick { fill: var(--vp-c-text-3); font-size: 9px; }
.lsq-axis-name { fill: var(--vp-c-text-3); font-size: 11px; }
.lsq-line { stroke: var(--vp-c-brand-1); stroke-width: 2.25; stroke-linecap: round; }
.lsq-res { stroke: var(--vp-c-red-1); stroke-width: 1.5; stroke-dasharray: 3 2; }
.lsq-square { fill: var(--vp-c-red-1); fill-opacity: 0.12; stroke: var(--vp-c-red-1); stroke-opacity: 0.4; }
.lsq-point { fill: var(--vp-c-text-1); stroke: var(--vp-c-bg); stroke-width: 1.5; }
.lsq-sse { color: var(--vp-c-red-1); }
.lsq-fit .ig-verdict { min-height: 3.2em; }
.lsq-controls { flex-direction: column; align-items: stretch; }
.lsq-row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.6rem; }
.lsq-row .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
